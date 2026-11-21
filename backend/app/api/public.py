from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.core.resolver import resolve_project
from app.models.project import Project
from app.models.site_settings import SiteSettings
from app.schemas.project import ProjectCemeteryResponse, ProjectPublicResponse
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
    summary="List public resolved projects",
    description=(
        "Returns public projects resolved through the Core Resolver (human overrides applied). "
        "Defaults to APPROVED projects. Can filter by status (e.g. APPROVED or REJECTED)."
    ),
)
async def list_public_projects(
    status_filter: Optional[str] = Query(
        default="APPROVED",
        alias="status",
        description="Filter by resolved project status (e.g. APPROVED, REJECTED)",
    ),
    db: AsyncSession = Depends(get_db),
) -> List[ProjectPublicResponse]:
    stmt = select(Project).order_by(Project.display_order.asc(), Project.created_at.desc())
    result = await db.execute(stmt)
    projects = result.scalars().all()

    resolved_list = [resolve_project(p) for p in projects]

    if status_filter:
        resolved_list = [
            rp for rp in resolved_list if rp.status.upper() == status_filter.upper()
        ]

    # Sort deterministically by effective display_order then created_at
    resolved_list.sort(key=lambda x: (x.display_order, x.created_at or 0))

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
            created_at=rp.created_at,
            updated_at=rp.updated_at,
        )
        for rp in resolved_list
    ]


@router.get(
    "/projects/cemetery",
    response_model=List[ProjectCemeteryResponse],
    summary="List rejected projects for the CRUD Cemetery",
    description="Returns projects rejected by AI/Judge with funny roasts and objective technical justifications.",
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
        created_at=rp.created_at,
        updated_at=rp.updated_at,
    )
