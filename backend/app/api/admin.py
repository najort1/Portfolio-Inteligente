import datetime
import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import insert, select
from sqlalchemy.dialects.postgresql import insert as postgresql_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db, require_admin
from app.core.resolver import resolve_project
from app.models.contact_message import ContactMessage
from app.models.project import Project
from app.models.reference import Reference
from app.models.site_settings import SiteSettings, default_judge_config
from app.models.sync_run import SyncRun
from app.schemas.auth import AuthUser
from app.schemas.contact_message import ContactMessageResponse, ContactMessageStatusUpdate
from app.schemas.project import ProjectAdminResponse
from app.schemas.reference import ReferenceAdminResponse
from app.schemas.site_settings import SiteSettingsAdminResponse
from app.schemas.sync_run import SyncRunResponse
from app.services.curator import run_curation_sync, trigger_frontend_revalidation
from app.services.seed import sanitize_mermaid_diagram

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(require_admin)])

SITE_SETTINGS_ID = 1

# 422 has two starlette constant names across supported versions; resolve once through
# __dict__ so this new validation path never touches the deprecated alias (which emits a
# warning on newer releases) and still works on older ones.
HTTP_422_UNPROCESSABLE = (
    status.__dict__.get("HTTP_422_UNPROCESSABLE_CONTENT")
    or status.__dict__.get("HTTP_422_UNPROCESSABLE_ENTITY")
    or 422
)

# Fields that are NOT NULL in the SiteSettings table. They may legitimately stay blank
# (neutral placeholder text) but must never be persisted as NULL, which would raise a
# database not-null violation instead of a client error.
SITE_SETTINGS_REQUIRED_TEXT_FIELDS = (
    "owner_name",
    "owner_title",
    "business_headline",
    "business_bio",
    "business_summary",
    "technical_headline",
    "technical_bio",
    "technical_summary",
)

# Owner identity is literally what the panel/admin uses to recognise the portfolio owner,
# so these two are the only fields required to be non-empty, both on first onboarding write
# and on later updates that touch them. Contact e-mail stays optional on purpose.
SITE_SETTINGS_OWNER_IDENTITY_FIELDS = ("owner_name", "owner_title")

# Transient neutral singleton returned by GET before the verified owner completes onboarding.
# Nothing is persisted: no demo owner name, e-mail, bio or project data is invented.
NEUTRAL_SITE_SETTINGS_VALUES: Dict[str, Any] = {
    "id": SITE_SETTINGS_ID,
    "owner_name": "",
    "owner_title": "",
    "avatar_url": None,
    "github_url": None,
    "linkedin_url": None,
    "email": None,
    "business_headline": "",
    "business_bio": "",
    "business_summary": "",
    "technical_headline": "",
    "technical_bio": "",
    "technical_summary": "",
    "about_title": None,
    "about_body": None,
    "location": None,
    "availability_note": None,
    "cv_url": None,
    "seo_description": None,
    "seo_og_image": None,
    "seo_keywords": None,
}


class UpdateSiteSettingsRequest(BaseModel):
    owner_name: Optional[str] = None
    owner_title: Optional[str] = None
    avatar_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    email: Optional[str] = None
    business_headline: Optional[str] = None
    business_bio: Optional[str] = None
    business_summary: Optional[str] = None
    technical_headline: Optional[str] = None
    technical_bio: Optional[str] = None
    technical_summary: Optional[str] = None
    about_title: Optional[str] = None
    about_body: Optional[str] = None
    location: Optional[str] = None
    availability_note: Optional[str] = None
    cv_url: Optional[str] = None
    seo_description: Optional[str] = None
    seo_og_image: Optional[str] = None
    seo_keywords: Optional[str] = None
    stack_groups: Optional[List[Dict[str, Any]]] = None
    translations: Optional[Dict[str, Any]] = None
    judge_config: Optional[Dict[str, Any]] = None


class CreateManualProjectRequest(BaseModel):
    slug: str
    title: str
    is_locked: bool = True
    is_featured: bool = False
    display_order: int = 0
    status: str = "APPROVED"
    primary_language: Optional[str] = None
    detected_stack: List[str] = Field(default_factory=list)
    business_copy: Optional[Dict[str, Any]] = None
    technical_copy: Optional[Dict[str, Any]] = None
    mermaid_diagram: Optional[str] = None
    technical_justification: Optional[str] = None
    demo_url: Optional[str] = None
    outcome_metrics: Optional[List[Dict[str, Any]]] = None
    translations: Optional[Dict[str, Any]] = None


class UpdateProjectRequest(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None
    is_locked: Optional[bool] = None
    is_featured: Optional[bool] = None
    display_order: Optional[int] = None
    human_overrides: Optional[Dict[str, Any]] = None
    business_copy: Optional[Dict[str, Any]] = None
    technical_copy: Optional[Dict[str, Any]] = None
    detected_stack: Optional[List[str]] = None
    mermaid_diagram: Optional[str] = None
    demo_url: Optional[str] = None
    outcome_metrics: Optional[List[Dict[str, Any]]] = None
    translations: Optional[Dict[str, Any]] = None


class ModerateReferenceRequest(BaseModel):
    status: Optional[str] = Field(default=None, description="'PUBLISHED' | 'REJECTED' | 'PENDING'")
    is_featured: Optional[bool] = None


class TriggerSyncRequest(BaseModel):
    full_rescan: Optional[bool] = False
    force: Optional[bool] = False
    dry_run: Optional[bool] = False


def _to_project_admin_response(p: Project) -> ProjectAdminResponse:
    rp = resolve_project(p)
    return ProjectAdminResponse(
        id=p.id,
        slug=p.slug,
        source=p.source,
        github_repo_id=p.github_repo_id,
        github_repo_name=p.github_repo_name,
        github_repo_url=p.github_repo_url,
        last_commit_sha=p.last_commit_sha,
        stars=p.stars,
        forks=p.forks,
        primary_language=p.primary_language,
        status=rp.status,
        is_locked=p.is_locked,
        is_featured=rp.is_featured,
        display_order=rp.display_order,
        title=rp.title,
        ai_score=p.ai_score,
        detected_stack=rp.detected_stack,
        business_copy=rp.business_copy,
        technical_copy=rp.technical_copy,
        mermaid_diagram=rp.mermaid_diagram,
        product_preview=rp.product_preview,
        demo_url=rp.demo_url,
        outcome_metrics=rp.outcome_metrics,
        translations=rp.translations,
        created_at=p.created_at,
        updated_at=p.updated_at,
        ai_status=p.ai_status,
        ai_technical_justification=p.ai_technical_justification,
        ai_rejection_roast=p.ai_rejection_roast,
        ai_detected_stack=p.ai_detected_stack or [],
        ai_business_copy=p.ai_business_copy,
        ai_technical_copy=p.ai_technical_copy,
        ai_mermaid_diagram=p.ai_mermaid_diagram,
        ai_product_preview=rp.ai_product_preview,
        human_overrides=p.human_overrides or {},
    )


# 1. Site Settings
def _neutral_site_settings_payload() -> SiteSettingsAdminResponse:
    """
    Builds the transient, non-persisted neutral singleton returned to the admin panel
    before the verified owner completes onboarding on a fresh database.
    """
    return SiteSettingsAdminResponse(
        **NEUTRAL_SITE_SETTINGS_VALUES,
        stack_groups=[],
        translations={},
        judge_config=default_judge_config(),
        updated_at=datetime.datetime.now(datetime.timezone.utc),
    )


def _with_default_judge_config(values: Dict[str, Any]) -> Dict[str, Any]:
    """Overlays any supplied judge config on top of the real project defaults."""
    merged_config = default_judge_config()
    supplied = values.get("judge_config")
    if isinstance(supplied, dict):
        merged_config.update(supplied)
    values["judge_config"] = merged_config
    return values


def _bootstrap_site_settings_values(fields: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes the initial row for a fresh database.

    NOT NULL text columns start as neutral empty strings instead of invented owner data,
    judge_config starts from the existing project defaults, and only fields explicitly
    supplied by the verified owner are applied.
    """
    values: Dict[str, Any] = {"id": SITE_SETTINGS_ID}
    for name in SITE_SETTINGS_REQUIRED_TEXT_FIELDS:
        values[name] = ""
    values["stack_groups"] = []
    values["translations"] = {}
    values.update(fields)
    return _with_default_judge_config(values)


def _bootstrap_insert_statement(values: Dict[str, Any], dialect_name: str):
    """
    Uses the narrowest supported per-dialect conflict clause so two concurrent first PUTs
    cannot raise an unhandled unique violation: the loser becomes a no-op INSERT and then
    performs a normal partial update on the row the winner committed.
    """
    if dialect_name == "sqlite":
        return (
            sqlite_insert(SiteSettings)
            .values(**values)
            .on_conflict_do_nothing(index_elements=["id"])
        )
    if dialect_name == "postgresql":
        return (
            postgresql_insert(SiteSettings)
            .values(**values)
            .on_conflict_do_nothing(index_elements=["id"])
        )
    return insert(SiteSettings).values(**values)


def _validate_site_settings_fields(
    fields: Dict[str, Any], *, require_owner_identity: bool
) -> Dict[str, Any]:
    """
    Validates only what the storage contract requires, plus the onboarding prerequisite:
    - `owner_name` / `owner_title` are always trimmed when supplied;
    - on the FIRST write (fresh database) both must be non-empty, which is the only
      mandatory owner identity and deliberately excludes a public contact e-mail;
    - explicitly null values for NOT NULL columns are rejected as a client error instead of
      surfacing a database not-null violation as a 500.

    Later PUTs keep their previous partial-update semantics: any subset of fields may be sent
    and a blank string is still accepted for columns that allow one.
    """
    cleaned = dict(fields)

    for name in SITE_SETTINGS_OWNER_IDENTITY_FIELDS:
        if name not in cleaned:
            continue
        raw = cleaned[name]
        if raw is None:
            raise HTTPException(
                status_code=HTTP_422_UNPROCESSABLE,
                detail=f"'{name}' cannot be null.",
            )
        cleaned[name] = str(raw).strip()

    for name in SITE_SETTINGS_REQUIRED_TEXT_FIELDS:
        if name in cleaned and cleaned[name] is None:
            raise HTTPException(
                status_code=HTTP_422_UNPROCESSABLE,
                detail=f"'{name}' cannot be null; use an empty string for a neutral value.",
            )

    for name in ("judge_config", "stack_groups", "translations"):
        if name in cleaned and cleaned[name] is None:
            raise HTTPException(
                status_code=HTTP_422_UNPROCESSABLE,
                detail=f"'{name}' cannot be null.",
            )

    if require_owner_identity:
        missing = [
            name
            for name in SITE_SETTINGS_OWNER_IDENTITY_FIELDS
            if not cleaned.get(name)
        ]
        if missing:
            raise HTTPException(
                status_code=HTTP_422_UNPROCESSABLE,
                detail=(
                    "Owner onboarding requires non-empty: " + ", ".join(missing) + "."
                ),
            )

    return cleaned


@router.get("/site-settings", response_model=SiteSettingsAdminResponse)
async def get_admin_site_settings(db: AsyncSession = Depends(get_db)):
    stmt = select(SiteSettings).where(SiteSettings.id == SITE_SETTINGS_ID)
    res = await db.execute(stmt)
    s = res.scalar_one_or_none()
    if not s:
        # Fresh database: return a valid transient neutral object so the panel can load
        # and the owner can complete onboarding through PUT. Nothing is persisted here.
        return _neutral_site_settings_payload()
    return SiteSettingsAdminResponse.model_validate(s)


@router.put("/site-settings", response_model=SiteSettingsAdminResponse)
async def update_admin_site_settings(
    payload: UpdateSiteSettingsRequest, db: AsyncSession = Depends(get_db)
):
    stmt = select(SiteSettings).where(SiteSettings.id == SITE_SETTINGS_ID)
    res = await db.execute(stmt)
    s = res.scalar_one_or_none()
    is_onboarding = s is None

    fields = _validate_site_settings_fields(
        payload.model_dump(exclude_unset=True),
        require_owner_identity=is_onboarding,
    )

    if is_onboarding:
        bind = db.get_bind()
        dialect_name = getattr(getattr(bind, "dialect", None), "name", "")
        insert_stmt = _bootstrap_insert_statement(
            _bootstrap_site_settings_values(fields), dialect_name
        )
        try:
            await db.execute(insert_stmt)
        except IntegrityError:
            # Fallback dialects without an ON CONFLICT clause: another request created the
            # singleton first, so continue with a regular partial update instead of failing.
            await db.rollback()
        res = await db.execute(
            select(SiteSettings).where(SiteSettings.id == SITE_SETTINGS_ID)
        )
        s = res.scalar_one_or_none()
        if s is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Site settings could not be initialized. Please retry.",
            )

    for field, val in fields.items():
        if field == "judge_config" and isinstance(val, dict) and s.judge_config:
            merged = dict(s.judge_config)
            merged.update(val)
            s.judge_config = merged
        else:
            setattr(s, field, val)

    await db.commit()
    await db.refresh(s)
    await trigger_frontend_revalidation()
    return SiteSettingsAdminResponse.model_validate(s)


# 2. Projects Management
@router.get("/projects", response_model=List[ProjectAdminResponse])
async def list_admin_projects(db: AsyncSession = Depends(get_db)):
    stmt = select(Project).order_by(Project.display_order.asc(), Project.created_at.desc())
    res = await db.execute(stmt)
    projects = res.scalars().all()
    return [_to_project_admin_response(p) for p in projects]


@router.post("/projects", response_model=ProjectAdminResponse, status_code=status.HTTP_201_CREATED)
async def create_manual_project(payload: CreateManualProjectRequest, db: AsyncSession = Depends(get_db)):
    # Check slug collision
    stmt = select(Project).where(Project.slug == payload.slug)
    res = await db.execute(stmt)
    if res.scalar_one_or_none():
        raise HTTPException(status_code=409, detail=f"Project with slug '{payload.slug}' already exists.")

    human_overrides = {
        "title": payload.title,
        "status": payload.status,
        "is_featured": payload.is_featured,
        "display_order": payload.display_order,
    }
    sanitized_mermaid = sanitize_mermaid_diagram(payload.mermaid_diagram) if payload.mermaid_diagram else None
    if payload.business_copy:
        human_overrides["business_copy"] = payload.business_copy
    if payload.technical_copy:
        human_overrides["technical_copy"] = payload.technical_copy
    if payload.detected_stack:
        human_overrides["detected_stack"] = payload.detected_stack
    if sanitized_mermaid:
        human_overrides["mermaid_diagram"] = sanitized_mermaid
    if payload.technical_justification:
        human_overrides["technical_justification"] = payload.technical_justification
    if payload.demo_url:
        human_overrides["demo_url"] = payload.demo_url
    if payload.outcome_metrics:
        human_overrides["outcome_metrics"] = payload.outcome_metrics
    if payload.translations:
        human_overrides["translations"] = payload.translations

    new_project = Project(
        id=uuid.uuid4(),
        slug=payload.slug,
        source="MANUAL",
        title=payload.title,
        status=payload.status,
        is_locked=payload.is_locked,
        is_featured=payload.is_featured,
        display_order=payload.display_order,
        primary_language=payload.primary_language,
        ai_detected_stack=payload.detected_stack,
        ai_business_copy=payload.business_copy,
        ai_technical_copy=payload.technical_copy,
        ai_mermaid_diagram=sanitized_mermaid,
        ai_technical_justification=payload.technical_justification,
        demo_url=payload.demo_url,
        outcome_metrics=payload.outcome_metrics or [],
        translations=payload.translations or {},
        human_overrides=human_overrides,
    )
    db.add(new_project)
    await db.commit()
    await db.refresh(new_project)
    await trigger_frontend_revalidation([new_project.slug])
    return _to_project_admin_response(new_project)


@router.get("/projects/{project_id}", response_model=ProjectAdminResponse)
async def get_admin_project(project_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    p = await db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return _to_project_admin_response(p)


@router.put("/projects/{project_id}", response_model=ProjectAdminResponse)
@router.patch("/projects/{project_id}", response_model=ProjectAdminResponse)
async def update_admin_project(
    project_id: uuid.UUID,
    payload: UpdateProjectRequest,
    db: AsyncSession = Depends(get_db),
):
    p = await db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    overrides = dict(p.human_overrides or {})

    if payload.is_locked is not None:
        p.is_locked = payload.is_locked

    # Apply overrides directly or via helper fields
    if payload.title is not None:
        overrides["title"] = payload.title
    if payload.status is not None:
        overrides["status"] = payload.status
        p.status = payload.status
    if payload.is_featured is not None:
        overrides["is_featured"] = payload.is_featured
        p.is_featured = payload.is_featured
    if payload.display_order is not None:
        overrides["display_order"] = payload.display_order
        p.display_order = payload.display_order
    if payload.business_copy is not None:
        overrides["business_copy"] = payload.business_copy
    if payload.technical_copy is not None:
        overrides["technical_copy"] = payload.technical_copy
    if payload.detected_stack is not None:
        overrides["detected_stack"] = payload.detected_stack
    if payload.mermaid_diagram is not None:
        overrides["mermaid_diagram"] = sanitize_mermaid_diagram(payload.mermaid_diagram)
    if payload.demo_url is not None:
        overrides["demo_url"] = payload.demo_url
        p.demo_url = payload.demo_url
    if payload.outcome_metrics is not None:
        overrides["outcome_metrics"] = payload.outcome_metrics
        p.outcome_metrics = payload.outcome_metrics
    if payload.translations is not None:
        overrides["translations"] = payload.translations
        p.translations = payload.translations
    if payload.human_overrides is not None:
        overrides.update(payload.human_overrides)
        if "mermaid_diagram" in overrides and overrides["mermaid_diagram"]:
            overrides["mermaid_diagram"] = sanitize_mermaid_diagram(overrides["mermaid_diagram"])

    p.human_overrides = overrides

    await db.commit()
    await db.refresh(p)
    await trigger_frontend_revalidation([p.slug])
    return _to_project_admin_response(p)


@router.delete("/projects/{project_id}")
async def delete_admin_project(project_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    p = await db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    slug = p.slug
    await db.delete(p)
    await db.commit()
    await trigger_frontend_revalidation([slug])
    return {"message": "Project deleted successfully", "id": str(project_id)}


@router.post("/projects/{project_id}/reset-overrides", response_model=ProjectAdminResponse)
async def reset_project_overrides(project_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    p = await db.get(Project, project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    p.human_overrides = {}
    if p.ai_status:
        p.status = p.ai_status

    await db.commit()
    await db.refresh(p)
    await trigger_frontend_revalidation([p.slug])
    return _to_project_admin_response(p)


# 3. References Moderation
@router.get("/references", response_model=List[ReferenceAdminResponse])
async def list_admin_references(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(Reference).order_by(Reference.created_at.desc())
    if status_filter:
        stmt = stmt.where(Reference.status == status_filter.upper())
    res = await db.execute(stmt)
    refs = res.scalars().all()
    return [ReferenceAdminResponse.model_validate(r) for r in refs]


@router.patch("/references/{reference_id}", response_model=ReferenceAdminResponse)
@router.put("/references/{reference_id}", response_model=ReferenceAdminResponse)
async def moderate_reference(
    reference_id: uuid.UUID,
    payload: ModerateReferenceRequest,
    db: AsyncSession = Depends(get_db),
):
    ref = await db.get(Reference, reference_id)
    if not ref:
        raise HTTPException(status_code=404, detail="Reference not found")

    if payload.status:
        valid_statuses = ("PENDING", "PUBLISHED", "REJECTED")
        if payload.status.upper() not in valid_statuses:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status '{payload.status}'. Allowed: {valid_statuses}",
            )
        ref.status = payload.status.upper()

    if payload.is_featured is not None:
        ref.is_featured = payload.is_featured

    await db.commit()
    await db.refresh(ref)
    await trigger_frontend_revalidation()
    return ReferenceAdminResponse.model_validate(ref)


@router.delete("/references/{reference_id}")
async def delete_admin_reference(reference_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    ref = await db.get(Reference, reference_id)
    if not ref:
        raise HTTPException(status_code=404, detail="Reference not found")
    await db.delete(ref)
    await db.commit()
    await trigger_frontend_revalidation()
    return {"message": "Reference deleted successfully", "id": str(reference_id)}


# 4. Curation Pipeline Trigger & Runs
@router.post("/sync", response_model=SyncRunResponse)
async def trigger_admin_sync(
    body: Optional[TriggerSyncRequest] = None,
    dry_run: bool = Query(default=False),
    force: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
):
    actual_dry_run = dry_run or (body.dry_run if body and body.dry_run is not None else False)
    actual_force = force or ((body.force or body.full_rescan) if body else False)

    try:
        sync_run = await run_curation_sync(
            session=db,
            trigger_type="MANUAL_ADMIN",
            dry_run=actual_dry_run,
            force=actual_force,
        )
        return SyncRunResponse.model_validate(sync_run)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Curation sync failed: {exc}",
        )


@router.get("/sync/runs", response_model=List[SyncRunResponse])
async def list_admin_sync_runs(
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(SyncRun).order_by(SyncRun.started_at.desc()).limit(limit)
    res = await db.execute(stmt)
    runs = res.scalars().all()
    return [SyncRunResponse.model_validate(r) for r in runs]


# 5. Contact Messages Management
@router.get("/contact-messages", response_model=List[ContactMessageResponse])
async def list_contact_messages(db: AsyncSession = Depends(get_db)):
    stmt = select(ContactMessage).order_by(ContactMessage.created_at.desc())
    res = await db.execute(stmt)
    messages = res.scalars().all()
    return [ContactMessageResponse.model_validate(m) for m in messages]


@router.patch("/contact-messages/{message_id}", response_model=ContactMessageResponse)
async def update_contact_message_status(
    message_id: uuid.UUID,
    payload: ContactMessageStatusUpdate,
    db: AsyncSession = Depends(get_db),
):
    msg = await db.get(ContactMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="Contact message not found")
    msg.status = payload.status
    await db.commit()
    await db.refresh(msg)
    return ContactMessageResponse.model_validate(msg)


@router.delete("/contact-messages/{message_id}")
async def delete_contact_message(
    message_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    msg = await db.get(ContactMessage, message_id)
    if not msg:
        raise HTTPException(status_code=404, detail="Contact message not found")
    await db.delete(msg)
    await db.commit()
    return {"ok": True, "message": "Contact message deleted successfully", "id": str(message_id)}
