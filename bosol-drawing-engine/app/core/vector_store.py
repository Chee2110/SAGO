"""
Module quản lý Vector Database (Giai đoạn 3 & 4).
Lưu trữ bền vững trên ổ cứng tại ./data/chroma_db/vector_index.json.
Hỗ trợ thêm các đoạn văn bản (chunks), xóa theo tài liệu, và tìm kiếm ngữ nghĩa (Semantic Search).
"""

import json
from pathlib import Path
from typing import Any
from app.config import settings
from app.core.embeddings import get_text_embedding, cosine_similarity


class LocalVectorStore:
    def __init__(self, storage_dir: Path | None = None):
        self.storage_dir = storage_dir or settings.CHROMA_DB_PATH
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        self.index_file = self.storage_dir / "vector_index.json"
        self.items: list[dict[str, Any]] = []
        self._last_mtime: float = 0.0
        self._load()

    def _load(self) -> None:
        if self.index_file.exists():
            try:
                self._last_mtime = self.index_file.stat().st_mtime
                self.items = json.loads(self.index_file.read_text(encoding="utf-8"))
            except Exception:
                self.items = []

    def _sync_if_modified(self) -> None:
        if self.index_file.exists():
            current_mtime = self.index_file.stat().st_mtime
            if current_mtime > self._last_mtime:
                self._load()

    def _save(self) -> None:
        tmp_file = self.index_file.with_suffix(".json.tmp")
        tmp_file.write_text(
            json.dumps(self.items, ensure_ascii=False),
            encoding="utf-8",
        )
        tmp_file.replace(self.index_file)
        if self.index_file.exists():
            self._last_mtime = self.index_file.stat().st_mtime

    def add_chunks(self, chunks: list[dict[str, Any]]) -> int:
        """
        Thêm danh sách chunks vào Vector DB.
        Mỗi chunk gồm: id, doc_id, filename, page, text, metadata.
        """
        if not chunks:
            return 0
        self._sync_if_modified()
        doc_ids = {c.get("doc_id") for c in chunks if c.get("doc_id")}
        if doc_ids:
            self.items = [it for it in self.items if it.get("doc_id") not in doc_ids]

        added = 0
        for chunk in chunks:
            text = chunk.get("text", "").strip()
            if not text:
                continue
            embedding = get_text_embedding(text)
            self.items.append(
                {
                    "id": chunk.get("id"),
                    "doc_id": chunk.get("doc_id"),
                    "filename": chunk.get("filename", ""),
                    "page": chunk.get("page", 1),
                    "chunk_index": chunk.get("chunk_index", 0),
                    "text": text,
                    "embedding": embedding,
                }
            )
            added += 1

        self._save()
        return added

    def delete_by_doc_id(self, doc_id: str) -> int:
        self._sync_if_modified()
        before = len(self.items)
        self.items = [it for it in self.items if it.get("doc_id") != doc_id]
        removed = before - len(self.items)
        if removed > 0:
            self._save()
        return removed

    def search_semantic(
        self, query: str, top_k: int = 10, doc_id: str | None = None
    ) -> list[dict[str, Any]]:
        """Tìm kiếm Top-K đoạn văn bản gần nghĩa nhất theo Vector Cosine Similarity."""
        self._sync_if_modified()
        if not self.items or not query.strip():
            return []
        q_vec = get_text_embedding(query)
        scored: list[dict[str, Any]] = []
        for item in self.items:
            if doc_id and item.get("doc_id") != doc_id:
                continue
            sim = cosine_similarity(q_vec, item.get("embedding", []))
            scored.append(
                {
                    "id": item["id"],
                    "doc_id": item.get("doc_id"),
                    "filename": item.get("filename"),
                    "page": item.get("page", 1),
                    "chunk_index": item.get("chunk_index", 0),
                    "text": item["text"],
                    "vector_score": round(sim, 4),
                }
            )
        scored.sort(key=lambda x: x["vector_score"], reverse=True)
        return scored[:top_k]

    def get_all_chunks(self, doc_id: str | None = None) -> list[dict[str, Any]]:
        self._sync_if_modified()
        if doc_id:
            return [it for it in self.items if it.get("doc_id") == doc_id]
        return list(self.items)

    def count(self) -> int:
        self._sync_if_modified()
        return len(self.items)


vector_store = LocalVectorStore()

