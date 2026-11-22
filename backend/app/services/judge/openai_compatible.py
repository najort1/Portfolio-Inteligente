import json
import logging
from typing import Any, Dict, Optional
import httpx

from app.config import settings
from app.schemas.judge import JudgeEvaluationSchema
from app.services.judge.base import BaseJudgeProvider
from app.services.judge.prompt import ANTI_INJECTION_DIRECTIVE, build_judge_prompt
from app.services.seed import sanitize_mermaid_diagram

logger = logging.getLogger(__name__)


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

        payload: Dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                response = await client.post(self.endpoint_url, json=payload, headers=headers)
                # If gateway rejects response_format (e.g. 400 Bad Request with format error), retry without it
                if response.status_code == 400 and "response_format" in response.text:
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
        try:
            choices = data.get("choices", [])
            if not choices:
                raise ValueError("No choices returned in chat completion response")

            raw_content = choices[0]["message"]["content"]
            if not raw_content:
                raise ValueError("Empty message content returned by LLM")

            # Strip markdown fences if returned
            cleaned = raw_content.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            elif cleaned.startswith("```"):
                cleaned = cleaned[3:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            cleaned = cleaned.strip()

            eval_dict = json.loads(cleaned)

            # Auto-sanitize Mermaid diagram if present
            if eval_dict.get("mermaid_diagram"):
                eval_dict["mermaid_diagram"] = sanitize_mermaid_diagram(eval_dict["mermaid_diagram"])

            parsed = JudgeEvaluationSchema.model_validate(eval_dict)
            min_score = float(judge_config.get("min_score_approval", 7.0))
            return parsed.apply_threshold(min_score)

        except Exception as exc:
            logger.error("Failed to parse OpenAI-compatible LLM response: %s (Raw: %s)", exc, data)
            raise ValueError(f"Invalid structured evaluation returned by LLM: {exc}") from exc
