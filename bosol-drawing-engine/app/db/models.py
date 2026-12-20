"""
Định nghĩa cấu trúc dữ liệu (Models / Schemas) cho:
- Phiên hội thoại (ChatSession)
- Tin nhắn (ChatMessage)
- Tài liệu nạp vào hệ thống (KnowledgeDocument)
"""

from typing import Any
from pydantic import BaseModel, Field


class ChatSessionModel(BaseModel):
    id: str
    title: str
    model: str = "qwen3.8:27b"
    mode: str = "default"
    system_prompt: str = ""
    pinned: bool = False
    created_at: str
    updated_at: str


class ChatMessageModel(BaseModel):
    id: str
    session_id: str
    role: str  # 'user' | 'assistant' | 'system'
    content: str
    attachments: list[dict[str, Any]] = Field(default_factory=list)
    citations: list[dict[str, Any]] = Field(default_factory=list)
    created_at: str


class KnowledgeDocumentModel(BaseModel):
    id: str
    filename: str
    file_path: str
    file_type: str
    file_size: int
    page_count: int = 1
    chunk_count: int = 0
    source_folder: str = "uploads"  # 'uploads' | 'knowledge_base'
    status: str = "indexed"
    created_at: str

