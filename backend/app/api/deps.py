from typing import AsyncGenerator, Optional
from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import decode_access_token, verify_worker_secret
from app.db.session import get_db
from app.schemas.auth import AuthUser


async def get_current_user_optional(
    request: Request,
    authorization: Optional[str] = Header(default=None),
    portfolio_session: Optional[str] = Cookie(default=None),
) -> Optional[AuthUser]:
    """
    Extracts and validates the current user session from either the 'Authorization: Bearer <token>'
    header or the 'portfolio_session' HTTP-only cookie. Returns None if unauthenticated.
    """
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    elif portfolio_session:
        token = portfolio_session

    if not token:
        return None

    payload = decode_access_token(token)
    if not payload:
        return None

    try:
        user_id = str(payload.get("sub") or payload.get("id"))
        username = str(payload.get("username", ""))
        role = str(payload.get("role", "guest"))
        oauth_provider = str(payload.get("oauth_provider", "github"))
        oauth_user_id = str(payload.get("oauth_user_id", user_id))
        author_name = str(payload.get("author_name", username))
        author_avatar_url = payload.get("author_avatar_url")
        author_profile_url = payload.get("author_profile_url")

        # Double check role against ADMIN_GITHUB_ID for github provider
        if oauth_provider == "github":
            try:
                numeric_id = int(oauth_user_id)
                if numeric_id == settings.ADMIN_GITHUB_ID:
                    role = "admin"
                else:
                    role = "guest"
            except (ValueError, TypeError):
                role = "guest"

        return AuthUser(
            id=user_id,
            username=username,
            role=role,
            oauth_provider=oauth_provider,
            oauth_user_id=oauth_user_id,
            author_name=author_name,
            author_avatar_url=author_avatar_url,
            author_profile_url=author_profile_url,
        )
    except Exception:
        return None


async def get_current_user(
    current_user: Optional[AuthUser] = Depends(get_current_user_optional),
) -> AuthUser:
    """Enforces that a user is authenticated."""
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in with GitHub or LinkedIn.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user


async def require_admin(
    current_user: Optional[AuthUser] = Depends(get_current_user_optional),
) -> AuthUser:
    """
    Enforces that the authenticated user has administrative privileges.
    Returns 401 if unauthenticated, and 403 if authenticated but not the authorized portfolio owner.
    """
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check numeric GitHub ID matches ADMIN_GITHUB_ID
    is_owner = False
    if current_user.oauth_provider == "github":
        try:
            numeric_id = int(current_user.oauth_user_id)
            if numeric_id == settings.ADMIN_GITHUB_ID:
                is_owner = True
        except (ValueError, TypeError):
            is_owner = False

    if not is_owner or current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Admin access is restricted to the verified portfolio owner.",
        )

    return current_user


async def require_worker_secret(
    x_worker_secret: Optional[str] = Header(default=None, alias="X-Worker-Secret"),
) -> None:
    """
    Protects internal endpoints by validating the X-Worker-Secret header using constant-time comparison.
    """
    if not verify_worker_secret(x_worker_secret):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Invalid or missing X-Worker-Secret header.",
        )


__all__ = [
    "get_db",
    "AsyncSession",
    "get_current_user_optional",
    "get_current_user",
    "require_admin",
    "require_worker_secret",
]
