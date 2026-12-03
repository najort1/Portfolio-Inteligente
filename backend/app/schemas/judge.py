from typing import List, Literal, Optional
from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator

from app.schemas.product_preview import JudgeProductPreview
from app.schemas.project import BusinessCopySchema, TechnicalCopySchema


class RepoContext(BaseModel):
    name: str
    owner: str
    description: Optional[str] = None
    primary_language: Optional[str] = None
    stars: int = 0
    forks: int = 0
    open_issues: int = 0
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    pushed_at: Optional[str] = None
    last_commit_sha: Optional[str] = None
    default_branch: str = "main"
    directory_tree: List[str] = Field(default_factory=list)
    manifests: dict = Field(default_factory=dict)
    key_files: dict = Field(default_factory=dict)
    code_samples: dict = Field(default_factory=dict)
    readme_excerpt: Optional[str] = None
    readme_path: Optional[str] = None


class JudgeEvaluationSchema(BaseModel):
    score: float = Field(..., ge=0.0, le=10.0, description="Architecture score from 0.0 to 10.0")
    approved: bool = Field(..., description="True if score >= min_score_approval")
    status: Literal["APPROVED", "REJECTED"]
    technical_justification: str = Field(..., min_length=15, description="Objective technical critique in PT-BR")
    rejection_roast: Optional[str] = Field(default=None, description="Humorous roast in PT-BR if rejected")
    detected_stack: List[str] = Field(default_factory=list, min_length=1)
    business_copy: BusinessCopySchema
    technical_copy: TechnicalCopySchema
    mermaid_diagram: Optional[str] = Field(default=None, description="Valid Mermaid.js architecture diagram")
    product_preview: JudgeProductPreview | None = None

    @field_validator("product_preview", mode="before")
    @classmethod
    def validate_optional_preview(cls, value: object) -> JudgeProductPreview | None:
        # An unusable preview must not discard the independent repository evaluation.
        if value is None:
            return None
        try:
            return JudgeProductPreview.model_validate(value)
        except ValidationError:
            return None

    @model_validator(mode="after")
    def validate_approval_consistency(self) -> "JudgeEvaluationSchema":
        # Security threats and prompt injection attempts are irrevocably rejected
        if any(threat in self.detected_stack for threat in ("Prompt Injection Attempt", "Security Threat")):
            self.approved = False
            self.status = "REJECTED"
            if not self.rejection_roast:
                self.rejection_roast = "Repositório rejeitado por conter tentativa de injeção de prompt ou ameaça de segurança."
            return self

        if self.score >= 7.0:
            if not self.approved:
                self.approved = True
            if self.status != "APPROVED":
                self.status = "APPROVED"
        else:
            if self.approved:
                self.approved = False
            if self.status != "REJECTED":
                self.status = "REJECTED"
            if not self.rejection_roast:
                self.rejection_roast = "Projeto rejeitado por não atingir a barra mínima de maturidade arquitetural."
        return self

    def apply_threshold(self, min_score: float) -> "JudgeEvaluationSchema":
        """
        Enforces a custom min_score_approval threshold on this evaluation.
        If detected_stack contains 'Prompt Injection Attempt' or 'Security Threat',
        or if the original status was a security rejection, the decision is IRREVOCABLE:
        self.approved = False and self.status = 'REJECTED', regardless of min_score.
        """
        is_security_rejection = (
            any(threat in self.detected_stack for threat in ("Prompt Injection Attempt", "Security Threat"))
            or (
                self.status == "REJECTED"
                and any(
                    kw in (self.technical_justification or "").lower()
                    for kw in ("injeção de prompt", "prompt injection", "segurança", "ameaça")
                )
            )
        )
        if is_security_rejection:
            self.approved = False
            self.status = "REJECTED"
            return self

        if self.score >= min_score:
            self.approved = True
            self.status = "APPROVED"
        else:
            self.approved = False
            self.status = "REJECTED"
            if not self.rejection_roast:
                self.rejection_roast = (
                    f"Projeto rejeitado por não atingir a nota mínima de aprovação configurada ({min_score:.1f})."
                )
        return self
