import asyncio
import logging
import re
from typing import Optional

from sqlalchemy import or_, select, tuple_
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.models.project import Project
from app.models.reference import Reference
from app.models.site_settings import SiteSettings
from app.services.portfolio_profile import OWNER_GITHUB_URL, PROJECTS_SEED, SITE_SETTINGS_SEED

logger = logging.getLogger(__name__)

LEGACY_DEMO_OWNER = "Lucas Vasconcelos"
LEGACY_DEMO_GITHUB = "https://github.com/lucasvasconcelos"
LEGACY_DEMO_PROJECTS = {
    "aurora-event-engine": 10101,
    "sentinel-guard-mesh": 10102,
    "pulse-metric-stream": 10103,
    "super-todo-app-react": 20101,
    "django-crud-blog-tutorial": 20102,
    "quick-weather-fetcher": 20103,
}
LEGACY_DEMO_MANUAL_SLUG = "legacy-bank-core-migration"
LEGACY_DEMO_MANUAL_TITLE = "Modernização e Migração Strangler Fig de Core Bancário (Case Enterprise)"
LEGACY_DEMO_REFERENCES = (("github", "gh_5481920"), ("linkedin", "li_9081273"), ("github", "gh_8192837"))

PROJECT_COPY_FIELDS = {
    "title": "title",
    "detected_stack": "ai_detected_stack",
    "business_copy": "ai_business_copy",
    "technical_copy": "ai_technical_copy",
    "mermaid_diagram": "ai_mermaid_diagram",
    "translations": "translations",
}


def sanitize_mermaid_diagram(diagram: Optional[str]) -> Optional[str]:
    """
    Sanitizes Mermaid.js flowchart diagrams to prevent syntax errors in Mermaid version 12+.
    Mermaid breaks when node labels contain unescaped parentheses, slashes, ampersands,
    or other special characters. This helper wraps any unquoted node label in double quotes:
    - ID[Label with special chars / (parens)] -> ID["Label with special chars / (parens)"]
    - ID[(Database Shape)] -> ID[("Database Shape")]
    """
    if not diagram:
        return diagram

    def replace_node(match: re.Match) -> str:
        node_id = match.group(1)
        content = match.group(2).strip()

        # Handle database cylinder [ ( ... ) ]
        if content.startswith("(") and content.endswith(")"):
            inner = content[1:-1].strip()
            if inner.startswith('"') and inner.endswith('"'):
                return f'{node_id}[({inner})]'
            return f'{node_id}[("{inner}")]'

        # Handle already quoted box ["..."]
        if content.startswith('"') and content.endswith('"'):
            return f'{node_id}[{content}]'

        # Standard box: wrap in double quotes
        return f'{node_id}["{content}"]'

    # Match node_id[...] where node_id is identifier and not preceded by [ or |
    return re.sub(r'(?<![\[|A-Za-z0-9_])([A-Za-z0-9_]+)\[([^\[\]\n]+)\]', replace_node, diagram)


async def _retire_legacy_demo_rows(session: AsyncSession) -> None:
    legacy_projects = await session.scalars(
        select(Project).where(
            or_(
                tuple_(Project.slug, Project.github_repo_id).in_(list(LEGACY_DEMO_PROJECTS.items())),
                (Project.slug == LEGACY_DEMO_MANUAL_SLUG)
                & (Project.source == "MANUAL")
                & Project.github_repo_id.is_(None)
                & (Project.title == LEGACY_DEMO_MANUAL_TITLE),
            ),
        ).with_for_update()
    )
    for project in legacy_projects:
        project.status = "HIDDEN"
        project.is_locked = True
        project.human_overrides = {**(project.human_overrides or {}), "status": "HIDDEN"}

    legacy_references = await session.scalars(
        select(Reference).where(
            tuple_(Reference.oauth_provider, Reference.oauth_user_id).in_(LEGACY_DEMO_REFERENCES),
        ).with_for_update()
    )
    for reference in legacy_references:
        reference.status = "REJECTED"


async def _seed_projects(session: AsyncSession) -> int:
    repo_ids = [data["github_repo_id"] for data in PROJECTS_SEED]
    slugs = [data["slug"] for data in PROJECTS_SEED]
    existing = list(await session.scalars(
        select(Project).where(or_(Project.github_repo_id.in_(repo_ids), Project.slug.in_(slugs))).with_for_update()
    ))
    projects_by_id = {project.github_repo_id: project for project in existing}
    existing_slugs = {project.slug for project in existing}
    changed = 0

    for display_order, data in enumerate(PROJECTS_SEED):
        slug = data["slug"]
        repo_id = data["github_repo_id"]
        repo_url = f"{OWNER_GITHUB_URL}/{slug}"
        project = projects_by_id.get(repo_id)
        base = {"status": "APPROVED", "is_featured": data.get("is_featured", True), "display_order": display_order}
        copy = {field: data[field] for field in PROJECT_COPY_FIELDS}

        if project is not None:
            # Preserve explicitly edited projects and adopt the known, unedited GitHub evaluations.
            if (
                project.source == "GITHUB_AI"
                and not project.is_locked
                and not project.human_overrides
                and (project.github_repo_url or "").casefold() == repo_url.casefold()
            ):
                project.is_locked = True
                project.status = base["status"]
                project.display_order = base["display_order"]
                project.is_featured = base["is_featured"]
                project.human_overrides = {
                    **base,
                    **copy,
                    "demo_url": None,
                    "outcome_metrics": [],
                    "technical_justification": None,
                    "rejection_roast": None,
                }
                changed += 1
        elif slug not in existing_slugs:
            session.add(Project(
                slug=slug,
                source="MANUAL",
                github_repo_id=repo_id,
                github_repo_name=repo_url.removeprefix("https://github.com/"),
                github_repo_url=repo_url,
                primary_language=data["primary_language"],
                stars=data.get("stars", 0),
                forks=data.get("forks", 0),
                is_locked=True,
                **base,
                **{column: copy[field] for field, column in PROJECT_COPY_FIELDS.items()},
            ))
            changed += 1

    return changed


async def seed_database(session: AsyncSession) -> dict[str, int]:
    """Install the portfolio content on a fresh DB or replace the recognized template."""
    counts = {"settings": 0, "projects": 0, "references": 0}
    site = await session.scalar(select(SiteSettings).where(SiteSettings.id == 1).with_for_update())

    if site is None:
        session.add(SiteSettings(**SITE_SETTINGS_SEED))
    elif site.owner_name == LEGACY_DEMO_OWNER and (site.github_url or "").rstrip("/").casefold() == LEGACY_DEMO_GITHUB:
        for key, value in SITE_SETTINGS_SEED.items():
            if key not in {"id", "judge_config"}:
                setattr(site, key, value)
        await _retire_legacy_demo_rows(session)
    else:
        return counts

    counts["settings"] = 1
    counts["projects"] = await _seed_projects(session)
    await session.commit()
    logger.info("Portfolio content initialized: %s", counts)
    return counts


async def repair_mermaid_diagrams(session: AsyncSession) -> int:
    """
    Repairs Mermaid diagram syntax across existing DB rows:
    - Wraps node labels containing special characters or spaces in double quotes.
    - Also repairs human_overrides['mermaid_diagram'] if present.
    Returns the number of projects updated.
    """
    stmt = select(Project)
    res = await session.execute(stmt)
    projects = res.scalars().all()
    updated_count = 0

    for proj in projects:
        changed = False
        if proj.ai_mermaid_diagram:
            sanitized = sanitize_mermaid_diagram(proj.ai_mermaid_diagram)
            if sanitized != proj.ai_mermaid_diagram:
                proj.ai_mermaid_diagram = sanitized
                changed = True

        if proj.human_overrides and isinstance(proj.human_overrides, dict):
            if "mermaid_diagram" in proj.human_overrides and proj.human_overrides["mermaid_diagram"]:
                sanitized_override = sanitize_mermaid_diagram(proj.human_overrides["mermaid_diagram"])
                if sanitized_override != proj.human_overrides["mermaid_diagram"]:
                    overrides = dict(proj.human_overrides)
                    overrides["mermaid_diagram"] = sanitized_override
                    proj.human_overrides = overrides
                    changed = True

        if changed:
            updated_count += 1

    if updated_count > 0:
        await session.flush()
        logger.info("Repaired Mermaid diagram syntax in %d project(s).", updated_count)

    return updated_count


async def main() -> None:
    async with async_session_factory() as session:
        counts = await seed_database(session)
        print(f"Seed complete: {counts}")


if __name__ == "__main__":
    asyncio.run(main())
