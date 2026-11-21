import datetime
import uuid
from typing import Optional
from pydantic import BaseModel, Field


class ReferenceBase(BaseModel):
    relationship_type: str = Field(..., max_length=100)
    content: str = Field(..., min_length=10, max_length=1500)
    project_id: Optional[uuid.UUID] = None


class ReferenceCreate(ReferenceBase):
    pass


class ReferencePublicResponse(BaseModel):
    id: uuid.UUID
    author_name: str
    author_avatar_url: Optional[str] = None
    author_profile_url: Optional[str] = None
    relationship_type: str
    content: str
    project_id: Optional[uuid.UUID] = None
    is_featured: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class ReferenceAdminResponse(ReferencePublicResponse):
    oauth_provider: str
    oauth_user_id: str
    status: str
    updated_at: datetime.datetime

    model_config = {"from_attributes": True}
