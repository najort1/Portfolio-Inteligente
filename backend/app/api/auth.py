import urllib.parse
from typing import Optional
from fastapi import APIRouter, Cookie, Depends, HTTPException, Query, Request, Response, status
from fastapi.responses import RedirectResponse
import httpx
from pydantic import BaseModel, Field

from app.api.deps import get_current_user
from app.config import settings
from app.core.security import create_access_token, generate_oauth_state, verify_oauth_state
from app.schemas.auth import AuthUser, OAuthLoginResponse, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["Auth"])


class DevLoginRequest(BaseModel):
    username: str = Field(default="lucasvasconcelos")
    role: str = Field(default="admin", description="'admin' | 'guest'")


@router.post(
    "/dev-login",
    response_model=TokenResponse,
    summary="Developer authentication for local environments",
    description="Issues a real signed JWT and sets portfolio_session cookie. Only enabled outside production.",
)
async def dev_login(
    payload: DevLoginRequest,
    response: Response,
) -> TokenResponse:
    if settings.ENVIRONMENT == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev login is disabled in production environments.",
        )

    if payload.role == "admin":
        user_id = str(settings.ADMIN_GITHUB_ID)
        role = "admin"
        username = payload.username or "lucasvasconcelos"
        author_name = "Lucas Vasconcelos"
    else:
        user_id = "554433"
        role = "guest"
        username = payload.username or "guest-dev"
        author_name = username.replace("-", " ").title()

    user = AuthUser(
        id=user_id,
        username=username,
        role=role,
        oauth_provider="github",
        oauth_user_id=user_id,
        author_name=author_name,
        author_avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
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
        samesite="lax",
        max_age=settings.JWT_EXPIRATION_HOURS * 3600,
        path="/",
    )

    return TokenResponse(access_token=jwt_token, token_type="bearer", user=user)


@router.get(
    "/{provider}/login",
    summary="Initiate OAuth 2.0 Login",
    description="Generates signed CSRF state and redirects to provider authorization URL.",
)
async def oauth_login(
    provider: str,
    response: Response,
    redirect: Optional[str] = Query(default=None, description="Optional post-login redirect path"),
) -> OAuthLoginResponse:
    provider = provider.lower()
    if provider not in ("github", "linkedin"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported OAuth provider: '{provider}'. Supported: 'github', 'linkedin'.",
        )

    state = generate_oauth_state(provider)
    response.set_cookie(
        key="oauth_state",
        value=state,
        httponly=True,
        samesite="lax",
        max_age=900,
        path="/",
    )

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

    return OAuthLoginResponse(authorization_url=auth_url, state=state)


@router.get(
    "/{provider}/callback",
    summary="OAuth 2.0 Callback",
    description="Verifies HMAC signed state and sets portfolio_session cookie.",
)
async def oauth_callback(
    provider: str,
    code: str = Query(...),
    state: str = Query(...),
    oauth_state: Optional[str] = Cookie(default=None),
    response: Response = None,
    mock_admin: Optional[bool] = Query(default=False),
) -> TokenResponse:
    provider = provider.lower()
    if provider not in ("github", "linkedin"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported provider: {provider}",
        )

    # 1. Verify CSRF State
    is_valid_state = verify_oauth_state(state, expected_provider=provider)
    if not is_valid_state:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Invalid or expired OAuth state token.",
        )

    if oauth_state and oauth_state != state:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: OAuth state cookie mismatch.",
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
            # Mock fallback is ONLY allowed in non-production environments
            if settings.ENVIRONMENT == "production":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="OAuth credentials required in production.",
                )

            # Deterministic Mock
            if mock_admin or "admin" in code:
                oauth_user_id = str(settings.ADMIN_GITHUB_ID)
                username = "lucasvasconcelos"
                author_name = "Lucas Vasconcelos"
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
        if settings.ENVIRONMENT == "production" and not (settings.LINKEDIN_CLIENT_ID and settings.LINKEDIN_CLIENT_SECRET):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OAuth credentials required in production.",
            )
        oauth_user_id = "li_user_9988"
        username = "linkedin_peer"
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

    response.set_cookie(
        key="portfolio_session",
        value=jwt_token,
        httponly=True,
        samesite="lax",
        max_age=settings.JWT_EXPIRATION_HOURS * 3600,
        path="/",
    )
    response.delete_cookie(key="oauth_state", path="/")

    return TokenResponse(access_token=jwt_token, token_type="bearer", user=user)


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
