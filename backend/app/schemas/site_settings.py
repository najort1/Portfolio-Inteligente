import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class JudgeConfigSchema(BaseModel):
    system_prompt: str
    min_score_approval: float = Field(default=7.0, ge=0.0, le=10.0)
    ignored_repos: List[str] = Field(default_factory=list)
    max_tokens_per_repo: int = Field(default=12000, ge=1000)
    ai_provider: str = Field(default="openai_compatible")
    openai_base_url: Optional[str] = None
    openai_model: Optional[str] = None
    openai_api_key: Optional[str] = None

    model_config = {"extra": "allow"}


class StackGroupSchema(BaseModel):
    domain: str
    items: List[str] = Field(default_factory=list)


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

    # About, Career & Profile
    about_title: Optional[str] = None
    about_body: Optional[str] = None
    location: Optional[str] = None
    availability_note: Optional[str] = None
    cv_url: Optional[str] = None

    # SEO & Metadata
    seo_description: Optional[str] = None
    seo_og_image: Optional[str] = None
    seo_keywords: Optional[str] = None

    # Structured Stack Groups & Multilingual Translations
    stack_groups: List[Dict[str, Any]] = Field(default_factory=list)
    translations: Dict[str, Any] = Field(default_factory=dict)

    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


class SiteSettingsAdminResponse(SiteSettingsPublicResponse):
    id: int
    judge_config: Dict[str, Any] = Field(default_factory=dict)

    model_config = {"from_attributes": True}
