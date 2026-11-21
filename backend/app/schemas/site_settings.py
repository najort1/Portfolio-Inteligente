import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class JudgeConfigSchema(BaseModel):
    system_prompt: str
    min_score_approval: float = Field(default=7.0, ge=0.0, le=10.0)
    ignored_repos: List[str] = Field(default_factory=list)
    max_tokens_per_repo: int = Field(default=12000, ge=1000)
    ai_provider: str = Field(default="gemini")


class SiteSettingsPublicResponse(BaseModel):
    owner_name: str
    owner_title: str
    avatar_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    email: Optional[str] = None

    # Business Persona
    business_headline: str
    business_bio: str
    business_summary: str

    # Technical Persona
    technical_headline: str
    technical_bio: str
    technical_summary: str

    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


class SiteSettingsAdminResponse(SiteSettingsPublicResponse):
    id: int
    judge_config: JudgeConfigSchema

    model_config = {"from_attributes": True}
