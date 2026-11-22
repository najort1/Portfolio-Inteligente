import json
import logging
import re
from typing import Any, Dict, List, Optional
import httpx

from app.config import settings
from app.schemas.judge import JudgeEvaluationSchema
from app.services.judge.base import BaseJudgeProvider
from app.services.judge.prompt import ANTI_INJECTION_DIRECTIVE, build_judge_prompt
from app.services.seed import sanitize_mermaid_diagram

logger = logging.getLogger(__name__)


def _extract_outermost_json(text: str) -> str:
    """Strips markdown fences and extracts the outermost {...} JSON block."""
    cleaned = text.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    cleaned = cleaned.strip()

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        cleaned = cleaned[start : end + 1]
    return cleaned


def _repair_and_parse_json(text: str) -> dict:
    """
    Attempts to parse JSON from model output, applying targeted repairs for
    unescaped double quotes and raw newlines inside string values (especially mermaid_diagram).
    """
    cleaned = _extract_outermost_json(text)

    # 1. Try direct parsing
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # 2. Targeted repair for mermaid_diagram with unescaped quotes or raw newlines
    def fix_mermaid(match: re.Match) -> str:
        prefix = match.group(1)
        inner = match.group(2)
        suffix = match.group(3)
        # Escape newlines
        inner_fixed = inner.replace("\r\n", "\\n").replace("\n", "\\n")
        # Escape double quotes not preceded by backslash
        inner_fixed = re.sub(r'(?<!\\)"', r'\"', inner_fixed)
        return prefix + inner_fixed + suffix

    pattern = r'("mermaid_diagram"\s*:\s*")(.*?)("\s*(?:,|\}))'
    repaired = re.sub(pattern, fix_mermaid, cleaned, flags=re.DOTALL)

    try:
        return json.loads(repaired)
    except json.JSONDecodeError:
        pass

    # 3. Targeted repair for other raw unescaped newlines in string properties
    repaired_newlines = re.sub(r'(?<!\\)\n', r'\\n', repaired)
    try:
        return json.loads(repaired_newlines)
    except json.JSONDecodeError:
        pass

    # 4. General repair: for any string field with unescaped internal quotes
    def fix_general_string(match: re.Match) -> str:
        key = match.group(1)
        inner = match.group(2)
        end_sep = match.group(3)
        inner_fixed = inner.replace("\r\n", "\\n").replace("\n", "\\n")
        inner_fixed = re.sub(r'(?<!\\)"', r'\"', inner_fixed)
        return f'{key}"{inner_fixed}"{end_sep}'

    pattern_general = r'("[\w_]+"\s*:\s*")(.*?)("(?:\s*,\s*"|\s*\}|\s*\]))'
    repaired_general = re.sub(pattern_general, fix_general_string, cleaned, flags=re.DOTALL)

    return json.loads(repaired_general)


class OpenAICompatibleJudgeProvider(BaseJudgeProvider):
    """
    OpenAI-compatible AI Judge Provider.
    Works with local LLM gateways (e.g. LiteLLM, vLLM, Ollama, custom proxy)
    running at endpoints like http://127.0.0.1:8787/v1/chat/completions
    with models such as 'gemini-auto', 'gpt-4o', etc.
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        model: Optional[str] = None,
        api_key: Optional[str] = None,
    ):
        raw_base = (base_url or settings.OPENAI_COMPATIBLE_BASE_URL).rstrip("/")
        if raw_base.endswith("/chat/completions"):
            self.endpoint_url = raw_base
        elif raw_base.endswith("/v1"):
            self.endpoint_url = f"{raw_base}/chat/completions"
        else:
            self.endpoint_url = f"{raw_base}/v1/chat/completions"

        self.model = model or settings.OPENAI_COMPATIBLE_MODEL
        self.api_key = api_key if api_key is not None else settings.OPENAI_COMPATIBLE_API_KEY

    async def _call_gateway(
        self,
        client: httpx.AsyncClient,
        messages: List[Dict[str, str]],
        headers: Dict[str, str],
        use_response_format: bool = True,
    ) -> str:
        """Sends chat completion request to the OpenAI-compatible gateway and extracts content."""
        payload: Dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "temperature": 0.2,
        }
        if use_response_format:
            payload["response_format"] = {"type": "json_object"}

        try:
            response = await client.post(self.endpoint_url, json=payload, headers=headers)
            # If gateway rejects response_format (e.g. 400 Bad Request with format error), retry without it
            if response.status_code == 400 and "response_format" in response.text and use_response_format:
                logger.warning("Gateway rejected response_format; retrying without it.")
                payload_fallback = {
                    "model": self.model,
                    "messages": messages,
                    "temperature": 0.2,
                }
                response = await client.post(
                    self.endpoint_url, json=payload_fallback, headers=headers
                )
        except httpx.RequestError as exc:
            error_msg = f"Network failure communicating with OpenAI-compatible gateway at '{self.endpoint_url}': {exc}"
            logger.error(error_msg)
            raise RuntimeError(error_msg) from exc

        if response.status_code != 200:
            error_msg = (
                f"OpenAI-compatible gateway error: HTTP {response.status_code} - {response.text}"
            )
            logger.error(error_msg)
            raise RuntimeError(error_msg)

        data = response.json()
        choices = data.get("choices", [])
        if not choices:
            raise ValueError("No choices returned in chat completion response")

        raw_content = choices[0]["message"]["content"]
        if not raw_content:
            raise ValueError("Empty message content returned by LLM")

        return raw_content

    async def evaluate_repository(
        self,
        repo_context: Dict[str, Any],
        judge_config: Dict[str, Any],
    ) -> JudgeEvaluationSchema:
        system_prompt = judge_config.get(
            "system_prompt",
            "Você é um Tech Lead e Juiz de Arquitetura de Software implacável e experiente.",
        )
        prompt_text = build_judge_prompt(system_prompt, repo_context)

        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if self.api_key and self.api_key not in ("not-needed", ""):
            headers["Authorization"] = f"Bearer {self.api_key}"

        messages = [
            {
                "role": "system",
                "content": f"{system_prompt}\n\n{ANTI_INJECTION_DIRECTIVE}",
            },
            {
                "role": "user",
                "content": prompt_text,
            },
        ]

        async with httpx.AsyncClient(timeout=60.0) as client:
            raw_content = await self._call_gateway(client, messages, headers)

            # Try parsing with targeted repair
            try:
                eval_dict = _repair_and_parse_json(raw_content)
            except Exception as first_exc:
                logger.warning(
                    "Initial model output unparseable (%s). Sending corrective re-request to gateway.",
                    first_exc,
                )
                # Corrective re-request to the gateway
                corrective_messages = list(messages) + [
                    {"role": "assistant", "content": raw_content},
                    {
                        "role": "user",
                        "content": (
                            f"The previous output had a JSON syntax error ({first_exc}). "
                            "Please return the EXACT SAME evaluation as STRICT, 100% valid JSON with all inner quotes properly escaped with backslashes."
                        ),
                    },
                ]
                retry_content = await self._call_gateway(client, corrective_messages, headers)
                try:
                    eval_dict = _repair_and_parse_json(retry_content)
                except Exception as retry_exc:
                    logger.error(
                        "Corrective response still unparseable (%s). Raw: %s",
                        retry_exc,
                        retry_content,
                    )
                    raise ValueError(f"Invalid structured evaluation returned by LLM: {retry_exc}") from retry_exc

            # Auto-sanitize Mermaid diagram if present
            if eval_dict.get("mermaid_diagram"):
                eval_dict["mermaid_diagram"] = sanitize_mermaid_diagram(eval_dict["mermaid_diagram"])

            parsed = JudgeEvaluationSchema.model_validate(eval_dict)
            min_score = float(judge_config.get("min_score_approval", 7.0))
            return parsed.apply_threshold(min_score)
