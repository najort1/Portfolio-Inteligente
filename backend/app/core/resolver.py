import copy
import uuid
from dataclasses import asdict, dataclass, field
from typing import Any, Dict, List, Optional
from app.models.project import Project
from app.schemas.product_preview import ProductPreviewSchema, parse_product_preview

OVERRIDABLE_FIELDS = {
    "title",
    "status",
    "business_copy",
    "technical_copy",
    "detected_stack",
    "mermaid_diagram",
    "technical_justification",
    "rejection_roast",
    "is_featured",
    "display_order",
    "demo_url",
    "outcome_metrics",
    "translations",
}


@dataclass
class ResolvedProject:
    """Effective, deterministic project view combining base, AI, and human overrides."""

    id: uuid.UUID
    slug: str
    source: str
    github_repo_id: Optional[int]
    github_repo_name: Optional[str]
    github_repo_url: Optional[str]
    last_commit_sha: Optional[str]
    stars: int
    forks: int
    primary_language: Optional[str]
    is_locked: bool
    created_at: Any
    updated_at: Any

    # Raw AI values
    ai_score: Optional[float]
    ai_status: Optional[str]
    ai_technical_justification: Optional[str]
    ai_rejection_roast: Optional[str]
    ai_detected_stack: List[str]
    ai_business_copy: Optional[Dict[str, Any]]
    ai_technical_copy: Optional[Dict[str, Any]]
    ai_mermaid_diagram: Optional[str]
    ai_product_preview: ProductPreviewSchema | None

    # Raw Human overrides
    human_overrides: Dict[str, Any]

    # Effective values (resolved from human_overrides with fallback to base/ai)
    title: str
    status: str
    business_copy: Optional[Dict[str, Any]]
    technical_copy: Optional[Dict[str, Any]]
    detected_stack: List[str]
    mermaid_diagram: Optional[str]
    product_preview: ProductPreviewSchema | None
    technical_justification: Optional[str]
    rejection_roast: Optional[str]
    is_featured: bool
    display_order: int
    demo_url: Optional[str] = None
    outcome_metrics: List[Dict[str, Any]] = field(default_factory=list)
    translations: Dict[str, Any] = field(default_factory=dict)

    # Metadata flag indicating if human overrides are active
    has_overrides: bool = field(default=False)

    def to_dict(self) -> Dict[str, Any]:
        """Convert the resolved project to a dictionary."""
        data = asdict(self)
        # Ensure UUID is serialized to string if needed
        data["id"] = str(self.id)
        return data

    def __getitem__(self, item: str) -> Any:
        return getattr(self, item)


def resolve_project(project: Project) -> ResolvedProject:
    """
    Resolve effective project view deterministically.
    Keys present in `human_overrides` take precedence over AI and base values.
    Raw `ai_*` columns on the database model are NEVER mutated.
    """
    overrides = project.human_overrides or {}

    effective_title = overrides.get("title", project.title)
    effective_status = overrides.get("status", project.status)
    effective_business_copy = overrides.get(
        "business_copy", project.ai_business_copy
    )
    effective_technical_copy = overrides.get(
        "technical_copy", project.ai_technical_copy
    )
    effective_detected_stack = (
        overrides["detected_stack"]
        if "detected_stack" in overrides
        else list(project.ai_detected_stack or [])
    )
    effective_mermaid_diagram = overrides.get(
        "mermaid_diagram", project.ai_mermaid_diagram
    )
    ai_product_preview = parse_product_preview(project.ai_product_preview)
    effective_technical_justification = overrides.get(
        "technical_justification", project.ai_technical_justification
    )
    effective_rejection_roast = overrides.get(
        "rejection_roast", project.ai_rejection_roast
    )
    effective_is_featured = (
        overrides["is_featured"]
        if "is_featured" in overrides
        else project.is_featured
    )
    effective_display_order = (
        overrides["display_order"]
        if "display_order" in overrides
        else project.display_order
    )
    effective_demo_url = overrides.get("demo_url", getattr(project, "demo_url", None))
    effective_outcome_metrics = (
        overrides["outcome_metrics"]
        if "outcome_metrics" in overrides
        else list(getattr(project, "outcome_metrics", None) or [])
    )
    effective_translations = (
        overrides["translations"]
        if "translations" in overrides
        else dict(getattr(project, "translations", None) or {})
    )

    has_active_overrides = any(k in overrides for k in OVERRIDABLE_FIELDS)

    return ResolvedProject(
        id=project.id,
        slug=project.slug,
        source=project.source,
        github_repo_id=project.github_repo_id,
        github_repo_name=project.github_repo_name,
        github_repo_url=project.github_repo_url,
        last_commit_sha=project.last_commit_sha,
        stars=project.stars,
        forks=project.forks,
        primary_language=project.primary_language,
        is_locked=project.is_locked,
        created_at=project.created_at,
        updated_at=project.updated_at,
        ai_score=project.ai_score,
        ai_status=project.ai_status,
        ai_technical_justification=project.ai_technical_justification,
        ai_rejection_roast=project.ai_rejection_roast,
        ai_detected_stack=list(project.ai_detected_stack or []),
        ai_business_copy=copy.deepcopy(project.ai_business_copy)
        if project.ai_business_copy
        else None,
        ai_technical_copy=copy.deepcopy(project.ai_technical_copy)
        if project.ai_technical_copy
        else None,
        ai_mermaid_diagram=project.ai_mermaid_diagram,
        ai_product_preview=ai_product_preview,
        human_overrides=copy.deepcopy(overrides),
        title=effective_title,
        status=effective_status,
        business_copy=effective_business_copy,
        technical_copy=effective_technical_copy,
        detected_stack=effective_detected_stack,
        mermaid_diagram=effective_mermaid_diagram,
        product_preview=ai_product_preview if effective_status == "APPROVED" else None,
        technical_justification=effective_technical_justification,
        rejection_roast=effective_rejection_roast,
        is_featured=effective_is_featured,
        display_order=effective_display_order,
        demo_url=effective_demo_url,
        outcome_metrics=effective_outcome_metrics,
        translations=effective_translations,
        has_overrides=has_active_overrides,
    )


def apply_ai_evaluation_to_project(
    project: Project,
    eval_result: Dict[str, Any],
    repo_meta: Dict[str, Any],
) -> Project:
    """
    Applies AI evaluation and GitHub metadata to a project model according to strict lock invariants:
    - If `project.is_locked` is True:
        * ONLY telemetry (`stars`, `forks`, `last_commit_sha`) is updated.
        * NO status, text, or `ai_*` fields are changed.
        * `human_overrides` are never modified.
    - If `project.is_locked` is False:
        * Telemetry (`stars`, `forks`, `last_commit_sha`, etc.) is updated.
        * `ai_*` fields are updated from `eval_result`.
        * Base status is updated to `eval_result["status"]` (or 'APPROVED' / 'REJECTED' derived from ai_status).
        * `human_overrides` are 100% preserved.
    """
    previous_commit = project.last_commit_sha
    # 1. Telemetry is always updated (even when locked)
    if "stars" in repo_meta:
        project.stars = repo_meta["stars"]
    if "forks" in repo_meta:
        project.forks = repo_meta["forks"]
    if repo_meta.get("last_commit_sha"):
        project.last_commit_sha = repo_meta["last_commit_sha"]
    if "primary_language" in repo_meta and repo_meta["primary_language"]:
        project.primary_language = repo_meta["primary_language"]
    if "github_repo_name" in repo_meta and repo_meta["github_repo_name"]:
        project.github_repo_name = repo_meta["github_repo_name"]
    if "github_repo_url" in repo_meta and repo_meta["github_repo_url"]:
        project.github_repo_url = repo_meta["github_repo_url"]

    # 2. If locked, stop here! Do NOT touch AI fields, status, or texts.
    if project.is_locked:
        return project

    # 3. Project is unlocked: update AI evaluation fields
    if "score" in eval_result:
        project.ai_score = float(eval_result["score"])
    elif "ai_score" in eval_result:
        project.ai_score = float(eval_result["ai_score"])

    eval_status = eval_result.get("status") or eval_result.get("ai_status")
    if eval_status:
        project.ai_status = eval_status
        # Only update project.status if no human override has claimed it
        if not project.human_overrides or "status" not in project.human_overrides:
            project.status = eval_status

    if "technical_justification" in eval_result:
        project.ai_technical_justification = eval_result["technical_justification"]
    elif "ai_technical_justification" in eval_result:
        project.ai_technical_justification = eval_result["ai_technical_justification"]

    if "rejection_roast" in eval_result:
        project.ai_rejection_roast = eval_result["rejection_roast"]
    elif "ai_rejection_roast" in eval_result:
        project.ai_rejection_roast = eval_result["ai_rejection_roast"]

    if "detected_stack" in eval_result:
        project.ai_detected_stack = eval_result["detected_stack"]
    elif "ai_detected_stack" in eval_result:
        project.ai_detected_stack = eval_result["ai_detected_stack"]

    if "business_copy" in eval_result:
        project.ai_business_copy = eval_result["business_copy"]
    elif "ai_business_copy" in eval_result:
        project.ai_business_copy = eval_result["ai_business_copy"]

    if "technical_copy" in eval_result:
        project.ai_technical_copy = eval_result["technical_copy"]
    elif "ai_technical_copy" in eval_result:
        project.ai_technical_copy = eval_result["ai_technical_copy"]

    if "mermaid_diagram" in eval_result:
        project.ai_mermaid_diagram = eval_result["mermaid_diagram"]
    elif "ai_mermaid_diagram" in eval_result:
        project.ai_mermaid_diagram = eval_result["ai_mermaid_diagram"]

    preview = parse_product_preview(eval_result.get("product_preview") or eval_result.get("ai_product_preview"))
    if preview is not None:
        project.ai_product_preview = preview.model_dump()
    elif (
        eval_result
        and previous_commit
        and repo_meta.get("last_commit_sha")
        and previous_commit != project.last_commit_sha
    ):
        project.ai_product_preview = None

    # Invariants: human_overrides are 100% preserved
    # (project.human_overrides remains whatever it was)
    return project
