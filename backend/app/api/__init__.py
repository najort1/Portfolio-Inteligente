from app.api.admin import router as admin_router
from app.api.auth import router as auth_router
from app.api.internal import router as internal_router
from app.api.public import router as public_router

__all__ = [
    "public_router",
    "auth_router",
    "admin_router",
    "internal_router",
]
