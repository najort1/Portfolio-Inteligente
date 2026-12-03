import datetime
import uuid
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field

from app.schemas.product_preview import ProductPreviewSchema


class BusinessCopySchema(BaseModel):
    pitch: str
    target_audience: str
    business_value: str
    problem_solved: str


class TechnicalCopySchema(BaseModel):
    architecture_summary: str
    key_patterns: str
    tech_highlights: str
    trade_offs: str


class ProjectPublicResponse(BaseModel):
    id: uuid.UUID
    slug: str
    source: str
    github_repo_id: Optional[int] = None
    github_repo_name: Optional[str] = None
    github_repo_url: Optional[str] = None
    last_commit_sha: Optional[str] = None
    stars: int = 0
    forks: int = 0
    primary_language: Optional[str] = None
    status: str
    is_locked: bool
    is_featured: bool
    display_order: int
    title: str
    ai_score: Optional[float] = None
    detected_stack: List[str] = Field(default_factory=list)
    business_copy: Optional[Dict[str, Any]] = None
    technical_copy: Optional[Dict[str, Any]] = None
    mermaid_diagram: Optional[str] = None
    product_preview: ProductPreviewSchema | None = None
    demo_url: Optional[str] = None
    outcome_metrics: List[Dict[str, Any]] = Field(default_factory=list)
    translations: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime.datetime
    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


class ProjectCemeteryResponse(BaseModel):
    id: uuid.UUID
    slug: str
    source: str
    github_repo_name: Optional[str] = None
    github_repo_url: Optional[str] = None
    stars: int = 0
    primary_language: Optional[str] = None
    status: str
    title: str
    ai_score: Optional[float] = None
    detected_stack: List[str] = Field(default_factory=list)
    technical_justification: Optional[str] = None
    rejection_roast: Optional[str] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class ProjectAdminResponse(ProjectPublicResponse):
    ai_status: Optional[str] = None
    ai_technical_justification: Optional[str] = None
    ai_rejection_roast: Optional[str] = None
    ai_detected_stack: List[str] = Field(default_factory=list)
    ai_business_copy: Optional[Dict[str, Any]] = None
    ai_technical_copy: Optional[Dict[str, Any]] = None
    ai_mermaid_diagram: Optional[str] = None
    ai_product_preview: ProductPreviewSchema | None = None
    human_overrides: Dict[str, Any] = Field(default_factory=dict)

    model_config = {"from_attributes": True}
