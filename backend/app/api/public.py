from collections import defaultdict
import time
import uuid
from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.config import settings
from app.core.resolver import resolve_project
from app.core.security import sanitize_user_text
from app.models.contact_message import ContactMessage
from app.models.project import Project
from app.models.reference import Reference
from app.models.site_settings import SiteSettings
from app.schemas.auth import AuthUser
from app.schemas.contact_message import ContactMessageCreate
from app.schemas.graph import GraphData, GraphLink, GraphNode
from app.schemas.project import ProjectCemeteryResponse, ProjectPublicResponse
from app.schemas.reference import ReferenceCreate, ReferencePublicResponse
from app.schemas.site_settings import SiteSettingsPublicResponse

router = APIRouter(prefix="/api/public", tags=["Public"])


@router.get(
    "/site-settings",
    response_model=SiteSettingsPublicResponse,
    summary="Get public site settings",
    description="Returns public owner info, business persona and technical persona texts in PT-BR.",
)
async def get_public_site_settings(
    db: AsyncSession = Depends(get_db),
) -> SiteSettingsPublicResponse:
    stmt = select(SiteSettings).where(SiteSettings.id == 1)
    result = await db.execute(stmt)
    settings_obj = result.scalar_one_or_none()

    if not settings_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Site settings not found. Please run the database seed.",
        )

    return SiteSettingsPublicResponse.model_validate(settings_obj)


@router.get(
    "/projects",
    response_model=List[ProjectPublicResponse],
    summary="List public resolved approved projects",
    description=(
        "Returns public projects resolved through the Core Resolver. "
        "Strictly only returns APPROVED projects. Rejects requests for non-approved statuses."
    ),
)
async def list_public_projects(
    status_filter: Optional[str] = Query(
        default=None,
        alias="status",
        description="Filter by project status. Only APPROVED is publicly accessible.",
    ),
    featured_only: Optional[bool] = Query(
        default=None,
        description="Filter by featured flag.",
    ),
    tech: Optional[str] = Query(
        default=None,
        description="Filter by technology in detected_stack (case-insensitive).",
    ),
    db: AsyncSession = Depends(get_db),
) -> List[ProjectPublicResponse]:
    # Security constraint: only APPROVED projects can ever be returned on this endpoint
    if status_filter and status_filter.upper() != "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Public projects endpoint only provides APPROVED projects. For rejected projects, use /api/public/cemetery.",
        )

    stmt = select(Project).order_by(Project.display_order.asc(), Project.created_at.desc())
    result = await db.execute(stmt)
    projects = result.scalars().all()

    # Resolve all projects deterministically
    resolved_list = [resolve_project(p) for p in projects]

    # Filter strictly to APPROVED projects
    resolved_list = [rp for rp in resolved_list if rp.status.upper() == "APPROVED"]

    # Optional featured filter
    if featured_only is not None:
        resolved_list = [rp for rp in resolved_list if rp.is_featured is featured_only]

    # Optional technology filter
    if tech:
        target_tech = tech.strip().lower()
        resolved_list = [
            rp
            for rp in resolved_list
            if any(target_tech == t.lower() for t in rp.detected_stack)
        ]

    # Deterministic sort: display_order ascending, then created_at descending
    resolved_list.sort(key=lambda x: (x.display_order, str(x.created_at or "")))

    return [
        ProjectPublicResponse(
            id=rp.id,
            slug=rp.slug,
            source=rp.source,
            github_repo_id=rp.github_repo_id,
            github_repo_name=rp.github_repo_name,
            github_repo_url=rp.github_repo_url,
            last_commit_sha=rp.last_commit_sha,
            stars=rp.stars,
            forks=rp.forks,
            primary_language=rp.primary_language,
            status=rp.status,
            is_locked=rp.is_locked,
            is_featured=rp.is_featured,
            display_order=rp.display_order,
            title=rp.title,
            ai_score=rp.ai_score,
            detected_stack=rp.detected_stack,
            business_copy=rp.business_copy,
            technical_copy=rp.technical_copy,
            mermaid_diagram=rp.mermaid_diagram,
            product_preview=rp.product_preview,
            demo_url=rp.demo_url,
            outcome_metrics=rp.outcome_metrics,
            translations=rp.translations,
            created_at=rp.created_at,
            updated_at=rp.updated_at,
        )
        for rp in resolved_list
    ]


@router.get(
    "/cemetery",
    response_model=List[ProjectCemeteryResponse],
    summary="List rejected projects for the CRUD Cemetery",
    description="Returns projects rejected by AI/Judge with funny roasts and objective technical justifications.",
)
@router.get(
    "/projects/cemetery",
    response_model=List[ProjectCemeteryResponse],
    summary="List rejected projects for the CRUD Cemetery (alias)",
)
async def list_cemetery_projects(
    db: AsyncSession = Depends(get_db),
) -> List[ProjectCemeteryResponse]:
    stmt = select(Project).order_by(Project.display_order.asc(), Project.created_at.desc())
    result = await db.execute(stmt)
    projects = result.scalars().all()

    resolved_list = [resolve_project(p) for p in projects]
    cemetery_list = [rp for rp in resolved_list if rp.status.upper() == "REJECTED"]

    return [
        ProjectCemeteryResponse(
            id=rp.id,
            slug=rp.slug,
            source=rp.source,
            github_repo_name=rp.github_repo_name,
            github_repo_url=rp.github_repo_url,
            stars=rp.stars,
            primary_language=rp.primary_language,
            status=rp.status,
            title=rp.title,
            ai_score=rp.ai_score,
            detected_stack=rp.detected_stack,
            technical_justification=rp.technical_justification,
            rejection_roast=rp.rejection_roast,
            created_at=rp.created_at,
        )
        for rp in cemetery_list
    ]


@router.get(
    "/projects/{slug}",
    response_model=ProjectPublicResponse,
    summary="Get single resolved project by slug",
    description="Returns a single approved project. Non-approved projects return 404.",
)
async def get_project_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db),
) -> ProjectPublicResponse:
    stmt = select(Project).where(Project.slug == slug)
    result = await db.execute(stmt)
    project = result.scalar_one_or_none()

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with slug '{slug}' not found",
        )

    rp = resolve_project(project)

    # Security check: never leak non-approved projects by slug
    if rp.status.upper() != "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project with slug '{slug}' not found",
        )

    return ProjectPublicResponse(
        id=rp.id,
        slug=rp.slug,
        source=rp.source,
        github_repo_id=rp.github_repo_id,
        github_repo_name=rp.github_repo_name,
        github_repo_url=rp.github_repo_url,
        last_commit_sha=rp.last_commit_sha,
        stars=rp.stars,
        forks=rp.forks,
        primary_language=rp.primary_language,
        status=rp.status,
        is_locked=rp.is_locked,
        is_featured=rp.is_featured,
        display_order=rp.display_order,
        title=rp.title,
        ai_score=rp.ai_score,
        detected_stack=rp.detected_stack,
        business_copy=rp.business_copy,
        technical_copy=rp.technical_copy,
        mermaid_diagram=rp.mermaid_diagram,
        product_preview=rp.product_preview,
        demo_url=rp.demo_url,
        outcome_metrics=rp.outcome_metrics,
        translations=rp.translations,
        created_at=rp.created_at,
        updated_at=rp.updated_at,
    )


@router.get(
    "/graph",
    response_model=GraphData,
    summary="Get interactive architecture and technology graph data",
    description="Generates nodes and links from all resolved approved projects and their tech stacks.",
)
async def get_public_graph_data(
    db: AsyncSession = Depends(get_db),
) -> GraphData:
    stmt = select(Project).order_by(Project.display_order.asc())
    result = await db.execute(stmt)
    projects = result.scalars().all()

    resolved_projects = [
        resolve_project(p) for p in projects if resolve_project(p).status.upper() == "APPROVED"
    ]

    nodes_map = {}
    links = []

    for p in resolved_projects:
        proj_node_id = f"proj-{p.slug}"
        if proj_node_id not in nodes_map:
            nodes_map[proj_node_id] = GraphNode(
                id=proj_node_id,
                name=p.title,
                group="project",
                val=18.0 + (p.stars * 0.1),
                color="#38bdf8",
                slug=p.slug,
            )

        for tech in p.detected_stack:
            tech_clean = tech.strip()
            tech_node_id = f"tech-{tech_clean.lower().replace(' ', '-')}"
            if tech_node_id not in nodes_map:
                nodes_map[tech_node_id] = GraphNode(
                    id=tech_node_id,
                    name=tech_clean,
                    group="technology",
                    val=10.0,
                    color="#818cf8",
                )
            else:
                nodes_map[tech_node_id].val += 2.0

            links.append(
                GraphLink(
                    source=proj_node_id,
                    target=tech_node_id,
                    relationship="USES",
                )
            )

    return GraphData(nodes=list(nodes_map.values()), links=links)


@router.get(
    "/references",
    response_model=List[ReferencePublicResponse],
    summary="List published social references and peer recommendations",
    description="Returns only approved and published references, ordered by is_featured DESC, created_at DESC.",
)
async def list_public_references(
    project_id: Optional[uuid.UUID] = Query(default=None, description="Filter by linked project UUID"),
    db: AsyncSession = Depends(get_db),
) -> List[ReferencePublicResponse]:
    stmt = select(Reference).where(Reference.status == "PUBLISHED")
    if project_id:
        stmt = stmt.where(Reference.project_id == project_id)

    stmt = stmt.order_by(Reference.is_featured.desc(), Reference.created_at.desc())
    result = await db.execute(stmt)
    refs = result.scalars().all()

    return [ReferencePublicResponse.model_validate(r) for r in refs]


@router.post(
    "/references",
    response_model=ReferencePublicResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a peer recommendation / social reference",
    description="Requires authenticated user session. Identity is bound from the OAuth token. Enforces 1 reference per account.",
)
async def create_reference(
    payload: ReferenceCreate,
    current_user: AuthUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReferencePublicResponse:
    # 1. Check if user already submitted a reference
    existing_stmt = select(Reference).where(
        Reference.oauth_provider == current_user.oauth_provider,
        Reference.oauth_user_id == current_user.oauth_user_id,
    )
    existing_res = await db.execute(existing_stmt)
    if existing_res.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A reference from this social account has already been submitted.",
        )

    # 2. Sanitize user text and enforce content boundaries
    sanitized_content = sanitize_user_text(payload.content)
    if len(sanitized_content) < 10 or len(sanitized_content) > 1500:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Reference content must be between 10 and 1500 characters after sanitization.",
        )

    sanitized_rel = sanitize_user_text(payload.relationship_type)
    if not sanitized_rel:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Relationship type is required.",
        )

    # 3. If project_id provided, verify project exists
    if payload.project_id:
        p_stmt = select(Project).where(Project.id == payload.project_id)
        p_res = await db.execute(p_stmt)
        if not p_res.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Referenced project {payload.project_id} not found.",
            )

    # 4. Create new pending reference
    new_ref = Reference(
        id=uuid.uuid4(),
        oauth_provider=current_user.oauth_provider,
        oauth_user_id=current_user.oauth_user_id,
        author_name=current_user.author_name,
        author_avatar_url=current_user.author_avatar_url,
        author_profile_url=current_user.author_profile_url,
        relationship_type=sanitized_rel,
        content=sanitized_content,
        project_id=payload.project_id,
        status="PENDING",
        is_featured=False,
    )
    db.add(new_ref)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A reference from this social account has already been submitted.",
        )
    await db.refresh(new_ref)

    return ReferencePublicResponse.model_validate(new_ref)


# In-memory sliding window rate limiter for contact form submissions (5 requests per rolling hour per IP)
_contact_submission_timestamps: Dict[str, List[float]] = defaultdict(list)
CONTACT_RATE_LIMIT_MAX_REQUESTS = 5
CONTACT_RATE_LIMIT_WINDOW_SECONDS = 3600.0
MAX_RATE_LIMITER_ENTRIES = 10000


def reset_contact_rate_limiter() -> None:
    """Helper to reset in-memory rate limiting state (useful for test isolation)."""
    _contact_submission_timestamps.clear()


def get_client_ip(request: Request) -> str:
    """
    Derives client identity safely:
    Uses request.client.host (the real TCP peer) by default.
    Only honors X-Forwarded-For if request.client.host is in settings.TRUSTED_PROXY_IPS,
    preventing arbitrary client-supplied XFF spoofing from bypassing rate limits.
    """
    peer_ip = request.client.host if request.client else "unknown"
    if peer_ip in settings.TRUSTED_PROXY_IPS:
        xff = request.headers.get("x-forwarded-for")
        if xff:
            first_entry = xff.split(",")[0].strip()
            if first_entry:
                return first_entry
    return peer_ip


def _prune_rate_limiter_map(cutoff: float) -> None:
    """Evicts expired timestamps and bounds the map to MAX_RATE_LIMITER_ENTRIES."""
    if len(_contact_submission_timestamps) < MAX_RATE_LIMITER_ENTRIES:
        return

    # Phase 1: remove keys with no timestamps newer than cutoff
    expired_keys = [
        ip for ip, timestamps in _contact_submission_timestamps.items()
        if not any(ts > cutoff for ts in timestamps)
    ]
    for k in expired_keys:
        del _contact_submission_timestamps[k]

    # Phase 2: if still at or above cap, evict oldest entries
    if len(_contact_submission_timestamps) >= MAX_RATE_LIMITER_ENTRIES:
        sorted_keys = sorted(
            _contact_submission_timestamps.keys(),
            key=lambda k: max(_contact_submission_timestamps[k]) if _contact_submission_timestamps[k] else 0,
        )
        excess = len(_contact_submission_timestamps) - MAX_RATE_LIMITER_ENTRIES + 1
        for k in sorted_keys[:excess]:
            del _contact_submission_timestamps[k]


@router.post(
    "/contact",
    status_code=status.HTTP_201_CREATED,
    summary="Submit a contact form message",
    description="Allows public visitors to send a message. Includes honeypot anti-spam check and per-IP rate limiting (5 req/hr).",
)
async def submit_contact_message(
    payload: ContactMessageCreate,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> dict:
    # 1. Anti-spam Honeypot: if website field is filled, silently return 200 without saving or counting against limit
    if payload.website:
        response.status_code = status.HTTP_200_OK
        return {"ok": True, "message": "Mensagem enviada com sucesso."}

    # 2. Extract client IP safely (peer IP unless peer is in TRUSTED_PROXY_IPS)
    client_ip = get_client_ip(request)

    # 3. Sliding window rate limit check with bounded map maintenance
    now = time.time()
    cutoff = now - CONTACT_RATE_LIMIT_WINDOW_SECONDS
    _prune_rate_limiter_map(cutoff)

    current_history = [ts for ts in _contact_submission_timestamps[client_ip] if ts > cutoff]
    if len(current_history) >= CONTACT_RATE_LIMIT_MAX_REQUESTS:
        _contact_submission_timestamps[client_ip] = current_history
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Muitas mensagens enviadas. Limite de 5 mensagens por hora excedido. Tente novamente mais tarde.",
        )

    clean_name = sanitize_user_text(payload.name)
    clean_message = sanitize_user_text(payload.message)
    clean_email = str(payload.email).strip().lower()

    if len(clean_name) < 2 or len(clean_name) > 120:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Nome deve conter entre 2 e 120 caracteres.",
        )
    if len(clean_message) < 10 or len(clean_message) > 2000:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Mensagem deve conter entre 10 e 2000 caracteres.",
        )

    msg = ContactMessage(
        id=uuid.uuid4(),
        name=clean_name,
        email=clean_email,
        message=clean_message,
        status="NEW",
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)

    # Record timestamp upon successful persistence
    current_history.append(now)
    _contact_submission_timestamps[client_ip] = current_history

    return {"ok": True, "id": str(msg.id), "message": "Mensagem enviada com sucesso."}
