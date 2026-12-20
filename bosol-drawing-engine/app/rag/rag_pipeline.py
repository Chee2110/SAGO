"""
Pipeline RAG Hoàn chỉnh (Giai đoạn 4 & Nâng cấp Đa Hãng / Lọc Thông Số):
- Nạp tài liệu (Ingest Document -> Chunking -> Vector Store).
- Tìm kiếm Lai (Hybrid Search = BM25 Keyword + Vector Semantic Search).
- Định tuyến 25 Thương hiệu Nhôm & So sánh chéo đa hãng (Multi-Brand Router).
- Lọc theo Thông số kỹ thuật số học (Độ dày, Tỉ trọng).
- Tạo ngữ cảnh kèm Nguồn trích dẫn [Nguồn: Tên file - Trang X].
"""

import hashlib
import math
import re
from pathlib import Path
from typing import Any
from app.core.vector_store import vector_store
from app.db.database import upsert_document
from app.rag.document_loader import load_document
from app.rag.chunker import build_document_chunks
from app.rag.reranker import (
    rerank_candidates,
    VI_STOPWORDS,
    GENERIC_HEADER_WORDS,
    detect_requested_brands,
    extract_numeric_filters,
    _chunk_matches_numeric_filters,
)


def ingest_file(
    file_path: str | Path,
    source_folder: str = "uploads",
    run_ocr: bool = False,
) -> dict[str, Any]:
    """Đọc file, cắt nhỏ thành chunks, lưu vào Vector DB và ghi nhận vào bảng documents."""
    path = Path(file_path)
    doc_id = "doc-" + hashlib.md5(str(path.resolve()).encode("utf-8")).hexdigest()[:12]

    pages = load_document(path, run_ocr=run_ocr)
    chunks = build_document_chunks(
        doc_id=doc_id,
        filename=path.name,
        pages_data=pages,
    )
    added_count = vector_store.add_chunks(chunks)

    doc_record = upsert_document(
        doc_id=doc_id,
        filename=path.name,
        file_path=str(path),
        file_type=path.suffix.lower().lstrip("."),
        file_size=path.stat().st_size if path.exists() else 0,
        page_count=len(pages),
        chunk_count=added_count,
        source_folder=source_folder,
    )
    return doc_record


def _bm25_search(
    query: str,
    all_chunks: list[dict[str, Any]],
    top_k: int = 12,
) -> dict[str, float]:
    """Thuật toán BM25 tìm kiếm theo từ khóa chính xác (đã lọc bỏ hư từ tiếng Việt)."""
    if not all_chunks or not query.strip():
        return {}
    raw_terms = [t for t in re.findall(r"\w+", query.lower()) if len(t) >= 2]
    q_terms = [t for t in raw_terms if t not in VI_STOPWORDS]
    has_digit = any(any(ch.isdigit() for ch in t) for t in raw_terms)
    specific_terms = [t for t in q_terms if t not in GENERIC_HEADER_WORDS]
    if not has_digit and not specific_terms:
        return {}
    if not q_terms:
        return {}

    n_docs = len(all_chunks)
    tokenized_docs = [re.findall(r"\w+", c.get("text", "").lower()) for c in all_chunks]
    avgdl = sum(len(d) for d in tokenized_docs) / max(n_docs, 1)

    idf: dict[str, float] = {}
    for term in set(q_terms):
        df = sum(1 for d in tokenized_docs if term in d)
        weight = 0.25 if term in GENERIC_HEADER_WORDS else 1.0
        idf[term] = math.log(1.0 + (n_docs - df + 0.5) / (df + 0.5)) * weight

    k1 = 1.5
    b = 0.75
    scores: dict[str, float] = {}
    max_score = 0.0

    for chunk, doc_tokens in zip(all_chunks, tokenized_docs):
        dl = len(doc_tokens)
        if dl == 0:
            continue
        score = 0.0
        for term in q_terms:
            tf = doc_tokens.count(term)
            if tf == 0:
                continue
            num = tf * (k1 + 1.0)
            den = tf + k1 * (1.0 - b + b * (dl / max(avgdl, 1.0)))
            score += idf.get(term, 0.0) * (num / den)
        if score > 0:
            scores[chunk["id"]] = score
            if score > max_score:
                max_score = score

    norm_denom = max(max_score, 2.5)
    if max_score > 0:
        for cid in scores:
            scores[cid] = round(min(1.0, scores[cid] / norm_denom), 4)
    return scores


def retrieve_hybrid_context(
    query: str,
    top_k: int = 5,
    doc_id: str | None = None,
) -> tuple[str, list[dict[str, Any]]]:
    """
    Thực hiện Hybrid Search (Vector + BM25 + Brand Router + Numeric Spec Filter)
    -> Reranker -> Trả về chuỗi Context & danh sách Citations.
    """
    all_chunks = vector_store.get_all_chunks(doc_id=doc_id)
    if not all_chunks:
        return "", []

    semantic_hits = vector_store.search_semantic(query, top_k=15, doc_id=doc_id)
    bm25_scores = _bm25_search(query, all_chunks, top_k=15)
    requested_brands = detect_requested_brands(query)
    num_filters = extract_numeric_filters(query)
    w_range = num_filters["weight_range"]
    t_range = num_filters["thickness_range"]
    has_num_filter = bool(w_range or t_range)

    merged_map: dict[str, dict[str, Any]] = {}
    for hit in semantic_hits:
        cid = hit["id"]
        merged_map[cid] = {
            **hit,
            "bm25_score": bm25_scores.get(cid, 0.0),
        }

    for chunk in all_chunks:
        cid = chunk["id"]
        if cid in merged_map:
            continue
        fname_l = chunk.get("filename", "").lower()
        b_score = bm25_scores.get(cid, 0.0)
        is_requested_brand = any(
            any(sub in fname_l for sub in f_subs) for _, f_subs in requested_brands
        )
        matches_spec = (
            _chunk_matches_numeric_filters(chunk.get("text", ""), w_range, t_range) > 0
            if has_num_filter
            else False
        )
        if b_score > 0.0 or is_requested_brand or matches_spec:
            merged_map[cid] = {
                "id": cid,
                "doc_id": chunk.get("doc_id"),
                "filename": chunk.get("filename"),
                "page": chunk.get("page", 1),
                "chunk_index": chunk.get("chunk_index", 0),
                "text": chunk.get("text", ""),
                "vector_score": 0.0,
                "bm25_score": b_score,
            }

    all_ranked = rerank_candidates(
        query, list(merged_map.values()), top_k=max(top_k * 4, 20)
    )

    # Nếu người dùng yêu cầu so sánh từ 2 hãng nhôm trở lên, lấy cân bằng số đoạn từ mỗi hãng
    if len(requested_brands) >= 2:
        per_brand_k = max(2, (top_k + len(requested_brands) - 1) // len(requested_brands))
        balanced: list[dict[str, Any]] = []
        used_ids: set[str] = set()
        for b_name, _ in requested_brands:
            b_items = [
                p
                for p in all_ranked
                if p.get("matched_brand") == b_name and p.get("rerank_score", 0.0) >= 0.35
            ][:per_brand_k]
            for it in b_items:
                if it["id"] not in used_ids:
                    balanced.append(it)
                    used_ids.add(it["id"])
        for it in all_ranked:
            if len(balanced) >= max(top_k, len(requested_brands) * 2):
                break
            if it["id"] not in used_ids and it.get("rerank_score", 0.0) >= 0.38:
                balanced.append(it)
                used_ids.add(it["id"])
        top_passages = balanced
    else:
        top_passages = [
            p
            for p in all_ranked
            if p.get("rerank_score", 0.0) >= 0.38
            and (
                p.get("bm25_score", 0.0) >= 0.12
                or bool(p.get("matched_brand"))
                or has_num_filter
            )
        ][:top_k]

    if not top_passages:
        return "", []

    # Nếu đoạn số [1] khớp chính xác mã hàng đơn lẻ (rerank_score >= 2.2) và chỉ hỏi 1 hãng, thu gọn các đoạn nhiễu
    top_score = top_passages[0].get("rerank_score", 0.0)
    if top_score >= 2.2 and len(requested_brands) <= 1 and not has_num_filter:
        top_passages = [
            p for p in top_passages if p.get("rerank_score", 0.0) >= top_score * 0.40
        ][:3]

    context_blocks: list[str] = []
    citations: list[dict[str, Any]] = []

    for idx, p in enumerate(top_passages, start=1):
        fname = p.get("filename", "Tài liệu")
        page = p.get("page", 1)
        snippet = p.get("text", "")
        tier_key = p.get("data_tier", "catalog")
        tier_label = p.get("tier_label", "Cấp 1: Catalogue")
        context_blocks.append(
            f"[{idx}] ({tier_label} • Nguồn: {fname} - Trang {page}):\n{snippet}"
        )
        citations.append(
            {
                "index": idx,
                "doc_id": p.get("doc_id"),
                "filename": fname,
                "page": page,
                "data_tier": tier_key,
                "tier_label": tier_label,
                "score": p.get("rerank_score", 0.0),
                "preview": snippet[:220] + ("..." if len(snippet) > 220 else ""),
            }
        )

    return "\n\n".join(context_blocks), citations
