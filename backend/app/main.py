import datetime
from contextlib import asynccontextmanager
from typing import AsyncGenerator
from fastapi import Depends, FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.deps import get_db
from app.api.internal import router as internal_router
from app.api.public import router as public_router
from app.config import settings
from app.db.base import Base
from app.db.session import async_session_factory, engine
from app.models.site_settings import SiteSettings
from app.schemas.health import HealthResponse
from app.services.seed import seed_database
from app.worker import setup_scheduler, shutdown_scheduler
import app.models  # noqa: F401


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    # 1. Ensure database schema exists
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # 2. Auto-seed database idempotently if SiteSettings is empty
    async with async_session_factory() as session:
        stmt = select(SiteSettings).where(SiteSettings.id == 1)
        res = await session.execute(stmt)
        if not res.scalar_one_or_none():
            await seed_database(session)

    # 3. Start background curation scheduler if enabled
    setup_scheduler(app)

    yield

    # Shutdown actions
    shutdown_scheduler()


app = FastAPI(
    title="Dynamic Autonomous Engineering Portfolio API",
    version="0.1.0",
    description="Dual-persona portfolio backend with AI evaluation, Core Resolver, and CRUD Cemetery.",
    lifespan=lifespan,
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"

    csp = (
        "default-src 'self'; "
        f"img-src 'self' data: https: {settings.FRONTEND_URL} https://images.unsplash.com https://avatars.githubusercontent.com https://media.licdn.com; "
        f"connect-src 'self' {settings.FRONTEND_URL} {settings.OPENAI_COMPATIBLE_BASE_URL} https://api.github.com https://api.linkedin.com; "
        "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; "
        "font-src 'self' data: https://cdn.jsdelivr.net; "
        "frame-ancestors 'none';"
    )
    response.headers["Content-Security-Policy"] = csp

    if settings.ENVIRONMENT == "production":
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"

    return response


@app.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    tags=["System"],
    summary="Health check and database connectivity",
)
async def health_check(db: AsyncSession = Depends(get_db)) -> HealthResponse:
    db_status = "connected"
    details = {}
    try:
        await db.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = f"error: {str(exc)}"
        details["error"] = str(exc)

    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        environment=settings.ENVIRONMENT,
        database=db_status,
        timestamp=datetime.datetime.now(datetime.timezone.utc),
        details=details if details else None,
    )


# Include API Routers
app.include_router(public_router)
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(internal_router)
