from abc import ABC, abstractmethod
from typing import Any, Dict
from app.schemas.judge import JudgeEvaluationSchema


class BaseJudgeProvider(ABC):
    """Abstract interface for software architecture AI judges."""

    @abstractmethod
    async def evaluate_repository(
        self,
        repo_context: Dict[str, Any],
        judge_config: Dict[str, Any],
    ) -> JudgeEvaluationSchema:
        """
        Evaluates a repository's context and returns a validated JudgeEvaluationSchema.
        """
        pass
