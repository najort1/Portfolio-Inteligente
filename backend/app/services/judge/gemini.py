import json
import logging
from typing import Any, Dict
import httpx

from app.config import settings
from app.schemas.judge import JudgeEvaluationSchema
from app.services.judge.base import BaseJudgeProvider
from app.services.judge.prompt import build_judge_prompt

logger = logging.getLogger(__name__)

GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"


class GeminiJudgeProvider(BaseJudgeProvider):
    """
    Google Gemini AI Judge Provider using structured JSON generation.
    Supports gemini-1.5-flash / gemini-2.0-flash models.
    """

    def __init__(self, api_key: str | None = None, model: str = "gemini-1.5-flash"):
        self.api_key = api_key or settings.GEMINI_API_KEY
        self.model = model

    async def evaluate_repository(
        self,
        repo_context: Dict[str, Any],
        judge_config: Dict[str, Any],
    ) -> JudgeEvaluationSchema:
        if not self.api_key:
            raise ValueError(
                "GEMINI_API_KEY is not configured. Please supply a valid API key or use MockJudgeProvider."
            )

        system_prompt = judge_config.get(
            "system_prompt",
            "Você é um Tech Lead e Juiz de Arquitetura de Software implacável.",
        )
        prompt_text = build_judge_prompt(system_prompt, repo_context)

        url = f"{GEMINI_API_BASE_URL}/{self.model}:generateContent?key={self.api_key}"

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt_text}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }

        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(url, json=payload)

        if response.status_code != 200:
            logger.error("Gemini API call failed with status %d: %s", response.status_code, response.text)
            raise RuntimeError(f"Gemini API returned status {response.status_code}: {response.text}")

        data = response.json()
        try:
            candidates = data.get("candidates", [])
            content_text = candidates[0]["content"]["parts"][0]["text"]
            eval_data = json.loads(content_text)
            parsed = JudgeEvaluationSchema.model_validate(eval_data)
            min_score = float(judge_config.get("min_score_approval", 7.0))
            return parsed.apply_threshold(min_score)
        except Exception as exc:
            logger.error("Failed to parse Gemini response: %s (Raw: %s)", exc, data)
            raise ValueError(f"Invalid structured evaluation returned by Gemini: {exc}") from exc
