"""
Module chuyển văn bản thành Vector số thực (Embedding - Giai đoạn 3).
- Ưu tiên gọi model Embedding trên Ollama (ví dụ: qwen3-embedding:0.6b) nếu đã được tải về máy.
- Tự động nhớ trạng thái và chuyển sang thuật toán băm ngữ nghĩa N-gram 256 chiều siêu tốc (<0.1ms)
  nếu máy chưa tải model Embedding riêng, giúp nạp hàng trăm trang tài liệu chỉ trong 1 giây.
"""

import hashlib
import math
import re
from app.core.ollama_client import ollama_client
from app.config import settings

_ollama_embed_checked = False
_ollama_embed_available = False


def _fallback_ngram_embedding(text: str, dim: int = 256) -> list[float]:
    """Tạo vector đặc trưng từ N-gram từ vựng & ký tự (khi chưa pull model embedding riêng)."""
    vec = [0.0] * dim
    cleaned = re.sub(r"\s+", " ", text.lower().strip())
    if not cleaned:
        return vec

    tokens = re.findall(r"\w+", cleaned)
    features = list(tokens)
    for i in range(len(tokens) - 1):
        features.append(f"{tokens[i]}_{tokens[i + 1]}")
    for i in range(len(cleaned) - 2):
        features.append(cleaned[i : i + 3])

    for feat in features:
        h = int(hashlib.md5(feat.encode("utf-8")).hexdigest(), 16)
        idx = h % dim
        sign = 1.0 if ((h >> 8) & 1) == 0 else -1.0
        vec[idx] += sign

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 0:
        vec = [round(v / norm, 6) for v in vec]
    return vec


def get_text_embedding(text: str) -> list[float]:
    """Chuyển đoạn văn bản thành Vector."""
    global _ollama_embed_checked, _ollama_embed_available
    if not text or not text.strip():
        return [0.0] * 256

    if not _ollama_embed_checked:
        _ollama_embed_checked = True
        health = ollama_client.check_health()
        installed = health.get("installed_models", [])
        _ollama_embed_available = any(
            settings.OLLAMA_EMBEDDING_MODEL in m for m in installed
        )

    if _ollama_embed_available:
        try:
            vec = ollama_client.create_embedding(
                text, model=settings.OLLAMA_EMBEDDING_MODEL
            )
            if vec and len(vec) > 0:
                return vec
        except Exception:
            _ollama_embed_available = False

    return _fallback_ngram_embedding(text)


def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    """Tính độ tương đồng Cosine giữa 2 vector."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)
