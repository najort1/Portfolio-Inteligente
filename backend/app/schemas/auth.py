from typing import Optional
from pydantic import BaseModel, Field


class AuthUser(BaseModel):
    id: str
    username: str
    role: str = Field(default="guest", description="'admin' | 'guest'")
    oauth_provider: str = Field(..., description="'github' | 'linkedin'")
    oauth_user_id: str
    author_name: str
    author_avatar_url: Optional[str] = None
    author_profile_url: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AuthUser


class OAuthLoginResponse(BaseModel):
    authorization_url: str
    state: str
