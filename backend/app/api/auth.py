import secrets
import time
import urllib.parse
import zlib
from typing import Dict, Optional, Tuple, Union
from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import RedirectResponse
import httpx
from pydantic import BaseModel, Field

from app.api.deps import get_current_user
from app.config import settings
from app.core.security import create_access_token, generate_oauth_state, verify_oauth_state
from app.schemas.auth import AuthUser, OAuthLoginResponse, TokenResponse
from app.services.portfolio_profile import OWNER_AVATAR_URL, OWNER_GITHUB_USERNAME, OWNER_NAME

router = APIRouter(prefix="/api/auth", tags=["Auth"])

# AR-017: Bounded in-memory store for one-time opaque OAuth authorization codes (code -> (TokenResponse, expiry_timestamp))
_ONE_TIME_AUTH_CODES: Dict[str, Tuple[TokenResponse, float]] = {}


def _cookies_require_secure() -> bool:
    """
    Browser cookies carrying the OAuth CSRF state and the exchanged session must only
    travel over HTTPS in production. HttpOnly and SameSite=Lax stay unchanged everywhere;
    local development and test environments keep working over plain HTTP.
    """
    return settings.ENVIRONMENT.lower() == "production"


def _cleanup_expired_auth_codes() -> None:
    """Removes expired one-time auth codes older than current timestamp."""
    now = time.time()
    expired = [k for k, (_, exp) in _ONE_TIME_AUTH_CODES.items() if exp < now]
    for k in expired:
        _ONE_TIME_AUTH_CODES.pop(k, None)


class DevLoginRequest(BaseModel):
    username: str = Field(default_factory=lambda: settings.GITHUB_USERNAME)
    role: str = Field(default="admin", description="'admin' | 'guest'")


class AuthExchangeRequest(BaseModel):
    code: str = Field(..., description="One-time opaque authentication code")


def _dev_owner_identity(username: str) -> tuple[str, str | None]:
    if username.casefold() == OWNER_GITHUB_USERNAME:
        return OWNER_NAME, OWNER_AVATAR_URL
    return username.replace("-", " ").replace("_", " ").title(), None


@router.post(
    "/dev-login",
    response_model=TokenResponse,
    summary="Developer authentication for local environments",
    description="Issues a real signed JWT and sets portfolio_session cookie. Only enabled outside production when ALLOW_DEV_AUTH=True or in test mode.",
)
async def dev_login(
    payload: DevLoginRequest,
    response: Response,
) -> TokenResponse:
    # AR-001: Only permit dev login if explicitly enabled or in test environment, and NEVER in production
    if not (settings.ALLOW_DEV_AUTH or settings.ENVIRONMENT == "test") or settings.ENVIRONMENT == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev login is disabled in this environment.",
        )

    if payload.role == "admin":
        user_id = str(settings.ADMIN_GITHUB_ID)
        role = "admin"
        username = payload.username or settings.GITHUB_USERNAME
        author_name, avatar_url = _dev_owner_identity(username)
    else:
        # AR-015: Deterministically derive a unique guest ID per username so different guests do not collide
        username = payload.username or "guest-dev"
        guest_num = 1000000 + (zlib.crc32(username.encode("utf-8")) % 9000000)
        if guest_num == settings.ADMIN_GITHUB_ID:
            guest_num += 1
        user_id = str(guest_num)
        role = "guest"
        author_name = username.replace("-", " ").replace("_", " ").title()
        avatar_url = None

    user = AuthUser(
        id=user_id,
        username=username,
        role=role,
        oauth_provider="github",
        oauth_user_id=user_id,
        author_name=author_name,
        author_avatar_url=avatar_url,
        author_profile_url=f"https://github.com/{username}",
    )

    jwt_token = create_access_token(
        {
            "sub": user.id,
            "id": user.id,
            "username": user.username,
            "role": user.role,
            "oauth_provider": user.oauth_provider,
            "oauth_user_id": user.oauth_user_id,
            "author_name": user.author_name,
            "author_avatar_url": user.author_avatar_url,
            "author_profile_url": user.author_profile_url,
        }
    )

    response.set_cookie(
        key="portfolio_session",
        value=jwt_token,
        httponly=True,
        secure=_cookies_require_secure(),
        samesite="lax",
        max_age=settings.JWT_EXPIRATION_HOURS * 3600,
        path="/",
    )

    return TokenResponse(access_token=jwt_token, token_type="bearer", user=user)


@router.post(
    "/exchange",
    response_model=TokenResponse,
    summary="Exchange one-time opaque authentication code for JWT session",
    description="Single-use exchange of opaque code issued during browser OAuth redirect. Prevents token leakage in URLs.",
)
async def exchange_auth_code(
    payload: Optional[AuthExchangeRequest] = None,
    code: Optional[str] = Query(default=None),
    response: Response = None,
) -> TokenResponse:
    # AR-017: Pop and invalidate single-use code immediately
    _cleanup_expired_auth_codes()
    raw_code = (payload.code if payload and payload.code else code) or ""
    if not raw_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Exchange code is required.",
        )

    entry = _ONE_TIME_AUTH_CODES.pop(raw_code, None)
    if not entry:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or expired authentication exchange code.",
        )

    token_resp, exp_time = entry
    if time.time() > exp_time:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Authentication exchange code has expired.",
        )

    if response:
        response.set_cookie(
            key="portfolio_session",
            value=token_resp.access_token,
            httponly=True,
            secure=_cookies_require_secure(),
            samesite="lax",
            max_age=settings.JWT_EXPIRATION_HOURS * 3600,
            path="/",
        )

    return token_resp


@router.get(
    "/{provider}/login",
    response_model=None,
    summary="Initiate OAuth 2.0 Login",
    description="Generates signed CSRF state and redirects to provider authorization URL or returns JSON.",
)
async def oauth_login(
    provider: str,
    request: Request,
    response: Response,
    redirect: Optional[str] = Query(default=None, description="Optional post-login redirect path"),
    response_mode: Optional[str] = Query(default=None, description="'redirect' or 'json'"),
) -> Union[OAuthLoginResponse, RedirectResponse]:
    provider = provider.lower()
    if provider not in ("github", "linkedin"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported OAuth provider: '{provider}'. Supported: 'github', 'linkedin'.",
        )

    if provider == "linkedin" and not settings.ENABLE_LINKEDIN_OAUTH:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Login com LinkedIn está desabilitado neste ambiente. Utilize o GitHub.",
        )

    state = generate_oauth_state(provider)

    if provider == "github":
        client_id = settings.GITHUB_CLIENT_ID
        if client_id:
            redirect_uri = f"{settings.BACKEND_URL}/api/auth/github/callback"
            auth_url = (
                f"https://github.com/login/oauth/authorize"
                f"?client_id={client_id}&redirect_uri={urllib.parse.quote(redirect_uri)}"
                f"&scope=read:user,user:email&state={state}"
            )
        else:
            if settings.ENVIRONMENT == "production":
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="GITHUB_CLIENT_ID not configured in production.",
                )
            # Dev / Mock authorization URL
            auth_url = f"{settings.BACKEND_URL}/api/auth/github/callback?code=mock_code&state={state}"
    else:  # linkedin
        client_id = settings.LINKEDIN_CLIENT_ID
        if client_id:
            redirect_uri = f"{settings.BACKEND_URL}/api/auth/linkedin/callback"
            auth_url = (
                f"https://www.linkedin.com/oauth/v2/authorization"
                f"?response_type=code&client_id={client_id}"
                f"&redirect_uri={urllib.parse.quote(redirect_uri)}&scope=openid%20profile%20email&state={state}"
            )
        else:
            if settings.ENVIRONMENT == "production":
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="LINKEDIN_CLIENT_ID not configured in production.",
                )
            # Dev / Mock authorization URL
            auth_url = f"{settings.BACKEND_URL}/api/auth/linkedin/callback?code=mock_code&state={state}"

    # AR-005: If accessed by browser navigation or response_mode=redirect, 302 redirect with cookie
    accept_header = request.headers.get("accept", "")
    if "text/html" in accept_header or response_mode == "redirect":
        redirect_resp = RedirectResponse(url=auth_url, status_code=302)
        redirect_resp.set_cookie(
            key="oauth_state",
            value=state,
            httponly=True,
            secure=_cookies_require_secure(),
            samesite="lax",
            max_age=900,
            path="/",
        )
        return redirect_resp

    # Default for API / tests
    response.set_cookie(
        key="oauth_state",
        value=state,
        httponly=True,
        secure=_cookies_require_secure(),
        samesite="lax",
        max_age=900,
        path="/",
    )
    return OAuthLoginResponse(authorization_url=auth_url, state=state)


@router.get(
    "/{provider}/callback",
    response_model=None,
    summary="OAuth 2.0 Callback",
    description="Verifies HMAC signed state and sets portfolio_session cookie.",
)
async def oauth_callback(
    provider: str,
    request: Request,
    code: str = Query(...),
    state: str = Query(...),
    oauth_state: Optional[str] = Cookie(default=None),
    response: Response = None,
    response_mode: Optional[str] = Query(default=None),
    mock_admin: Optional[bool] = Query(default=False),
) -> Union[TokenResponse, RedirectResponse]:
    provider = provider.lower()
    if provider not in ("github", "linkedin"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported provider: {provider}",
        )

    if provider == "linkedin" and not settings.ENABLE_LINKEDIN_OAUTH:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Login com LinkedIn está desabilitado neste ambiente. Utilize o GitHub.",
        )

    # 1. Verify CSRF State
    is_valid_state = verify_oauth_state(state, expected_provider=provider)
    if not is_valid_state:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Invalid or expired OAuth state token.",
        )

    # AR-007: Enforce that oauth_state cookie must be present and match state
    if not oauth_state or not secrets.compare_digest(oauth_state, state):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Missing or mismatched OAuth state cookie.",
        )

    # 2. Resolve Profile Data
    author_name = "Developer User"
    username = "developer"
    avatar_url = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
    profile_url = None
    role = "guest"
    oauth_user_id = "12345"

    if provider == "github":
        client_id = settings.GITHUB_CLIENT_ID
        client_secret = settings.GITHUB_CLIENT_SECRET

        if client_id and client_secret and code != "mock_code":
            # Real GitHub OAuth exchange
            async with httpx.AsyncClient(timeout=10.0) as client:
                token_resp = await client.post(
                    "https://github.com/login/oauth/access_token",
                    headers={"Accept": "application/json"},
                    data={
                        "client_id": client_id,
                        "client_secret": client_secret,
                        "code": code,
                    },
                )
                token_data = token_resp.json()
                access_tok = token_data.get("access_token")

                if not access_tok:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Failed to retrieve access token from GitHub.",
                    )

                user_resp = await client.get(
                    "https://api.github.com/user",
                    headers={
                        "Authorization": f"Bearer {access_tok}",
                        "User-Agent": "Portfolio-Auth/1.0",
                    },
                )
                u_data = user_resp.json()
                oauth_user_id = str(u_data.get("id"))
                username = u_data.get("login", "unknown")
                author_name = u_data.get("name") or username
                avatar_url = u_data.get("avatar_url")
                profile_url = u_data.get("html_url")
        else:
            # Mock fallback is ONLY allowed when ALLOW_DEV_AUTH or ENVIRONMENT == 'test', and NEVER in production
            if not (settings.ALLOW_DEV_AUTH or settings.ENVIRONMENT == "test") or settings.ENVIRONMENT == "production":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Mock OAuth is disabled in this environment.",
                )

            # Deterministic Mock
            if mock_admin or "admin" in code:
                oauth_user_id = str(settings.ADMIN_GITHUB_ID)
                username = settings.GITHUB_USERNAME
                author_name, avatar_url = _dev_owner_identity(username)
                role = "admin"
                profile_url = f"https://github.com/{username}"
            else:
                oauth_user_id = "554433"
                username = "guest-dev"
                author_name = "Guest Engineer"
                profile_url = f"https://github.com/{username}"

        # Enforce strict numeric GitHub ID check for admin role
        try:
            if int(oauth_user_id) == settings.ADMIN_GITHUB_ID:
                role = "admin"
            else:
                role = "guest"
        except (ValueError, TypeError):
            role = "guest"

    else:  # linkedin
        client_id = settings.LINKEDIN_CLIENT_ID
        client_secret = settings.LINKEDIN_CLIENT_SECRET

        if client_id and client_secret and code != "mock_code":
            # AR-006: Real LinkedIn OIDC exchange
            redirect_uri = f"{settings.BACKEND_URL}/api/auth/linkedin/callback"
            async with httpx.AsyncClient(timeout=10.0) as client:
                token_resp = await client.post(
                    "https://www.linkedin.com/oauth/v2/accessToken",
                    headers={"Content-Type": "application/x-www-form-urlencoded"},
                    data={
                        "grant_type": "authorization_code",
                        "code": code,
                        "redirect_uri": redirect_uri,
                        "client_id": client_id,
                        "client_secret": client_secret,
                    },
                )
                token_data = token_resp.json()
                access_tok = token_data.get("access_token")
                if not access_tok:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Failed to retrieve access token from LinkedIn.",
                    )
                user_resp = await client.get(
                    "https://api.linkedin.com/v2/userinfo",
                    headers={"Authorization": f"Bearer {access_tok}"},
                )
                u_data = user_resp.json()
                oauth_user_id = str(u_data.get("sub", ""))
                author_name = u_data.get("name") or "LinkedIn User"
                username = u_data.get("email") or author_name.lower().replace(" ", "_")
                avatar_url = u_data.get("picture")
                profile_url = None
                role = "guest"
        else:
            if not (settings.ALLOW_DEV_AUTH or settings.ENVIRONMENT == "test") or settings.ENVIRONMENT == "production":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Mock OAuth is disabled in this environment.",
                )
            oauth_user_id = f"li_user_{code}"
            username = f"linkedin_{code}"
            author_name = "Colleague Peer"
            profile_url = "https://linkedin.com/in/peer"
            role = "guest"

    # 3. Create Session JWT
    user = AuthUser(
        id=oauth_user_id,
        username=username,
        role=role,
        oauth_provider=provider,
        oauth_user_id=oauth_user_id,
        author_name=author_name,
        author_avatar_url=avatar_url,
        author_profile_url=profile_url,
    )

    jwt_token = create_access_token(
        {
            "sub": user.id,
            "id": user.id,
            "username": user.username,
            "role": user.role,
            "oauth_provider": user.oauth_provider,
            "oauth_user_id": user.oauth_user_id,
            "author_name": user.author_name,
            "author_avatar_url": user.author_avatar_url,
            "author_profile_url": user.author_profile_url,
        }
    )

    token_resp_obj = TokenResponse(access_token=jwt_token, token_type="bearer", user=user)

    # AR-005 & AR-017: If browser request or response_mode=redirect, issue single-use opaque code
    accept_header = request.headers.get("accept", "")
    if "text/html" in accept_header or response_mode == "redirect":
        _cleanup_expired_auth_codes()
        auth_code = secrets.token_urlsafe(32)
        _ONE_TIME_AUTH_CODES[auth_code] = (token_resp_obj, time.time() + 60.0)

        dest_url = (
            f"{settings.FRONTEND_URL}/admin?auth_code={auth_code}"
            if role == "admin"
            else f"{settings.FRONTEND_URL}/?auth_code={auth_code}"
        )
        redirect_resp = RedirectResponse(url=dest_url, status_code=302)
        redirect_resp.set_cookie(
            key="portfolio_session",
            value=jwt_token,
            httponly=True,
            secure=_cookies_require_secure(),
            samesite="lax",
            max_age=settings.JWT_EXPIRATION_HOURS * 3600,
            path="/",
        )
        redirect_resp.delete_cookie(key="oauth_state", path="/")
        return redirect_resp

    if response:
        response.set_cookie(
            key="portfolio_session",
            value=jwt_token,
            httponly=True,
            secure=_cookies_require_secure(),
            samesite="lax",
            max_age=settings.JWT_EXPIRATION_HOURS * 3600,
            path="/",
        )
        response.delete_cookie(key="oauth_state", path="/")

    return token_resp_obj


@router.get(
    "/me",
    response_model=AuthUser,
    summary="Get current user profile",
    description="Returns the authenticated user extracted from the JWT session.",
)
async def get_me(current_user: AuthUser = Depends(get_current_user)) -> AuthUser:
    return current_user


@router.post(
    "/logout",
    summary="Log out user",
    description="Clears the session cookie.",
)
async def logout(response: Response) -> dict:
    response.delete_cookie(key="portfolio_session", path="/")
    return {"message": "Logged out successfully"}
