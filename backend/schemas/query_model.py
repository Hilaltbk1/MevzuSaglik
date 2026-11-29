from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel

class QueryRequest(BaseModel):
    query: str
    user_name: str
    session_uuid: str

class SourceItem(BaseModel):
    title: str
    url: str = ""
    article: str = ""
    snippet: str = ""

class QueryResponse(BaseModel):
    query: str
    answer: str
    sources: List[str]
    sources_detail: Optional[List[SourceItem]] = None
    status: Optional[str] = None
    session_uuid: str