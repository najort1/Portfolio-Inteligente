import datetime
import uuid
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr = Field(..., min_length=5, max_length=200)
    message: str = Field(..., min_length=10, max_length=2000)
    website: Optional[str] = Field(
        default=None,
        description="Honeypot field for anti-spam. Must remain empty for genuine submissions.",
    )


class ContactMessageResponse(BaseModel):
    id: uuid.UUID
    name: str
    email: str
    message: str
    status: str
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class ContactMessageStatusUpdate(BaseModel):
    status: Literal["NEW", "READ"]
