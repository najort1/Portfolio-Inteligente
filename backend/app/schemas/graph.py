from typing import List, Optional
from pydantic import BaseModel, Field


class GraphNode(BaseModel):
    id: str
    name: str
    group: str = Field(..., description="'project' | 'technology' | 'domain'")
    val: float = Field(default=10.0)
    color: Optional[str] = None
    slug: Optional[str] = None


class GraphLink(BaseModel):
    source: str
    target: str
    relationship: str = Field(default="USES")


class GraphData(BaseModel):
    nodes: List[GraphNode] = Field(default_factory=list)
    links: List[GraphLink] = Field(default_factory=list)
