from pydantic import BaseModel
from typing import Optional, List
from datetime import date

# Auth models
class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    success: bool
    message: str
    token: Optional[str] = None
    username: Optional[str] = None

# Document models
class Document(BaseModel):
    id: str
    name: str
    pages: int
    upload_date: str
    user_id: str
    chunks: int

class DocumentResponse(BaseModel):
    success: bool
    message: str
    document: Optional[Document] = None

class DocumentListResponse(BaseModel):
    documents: List[Document]

# Stats models
class Stats(BaseModel):
    total_docs: int
    total_pages: int
    total_chunks: int
    last_upload: Optional[str] = None

class StatsResponse(BaseModel):
    stats: Stats

# Chat models
class ChatMessage(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str

class ChatRequest(BaseModel):
    doc_id: str
    query: str
    history: List[ChatMessage] = []

class Source(BaseModel):
    page: int
    snippet: str

class ChatResponse(BaseModel):
    success: bool
    message: str
    sources: Optional[List[Source]] = None
