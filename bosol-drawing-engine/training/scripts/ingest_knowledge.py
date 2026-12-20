"""
Script quét toàn bộ tài liệu trong thư mục training/knowledge_base/ và PDF_TEST/
để nạp tự động vào Vector Database (ChromaDB / LocalVectorStore).
Hỗ trợ:
- Đồng bộ thông minh (Incremental Sync): Chỉ nạp lại file mới hoặc có thay đổi dung lượng (trừ khi force=True).
- Khử trùng lặp file (MD5 Content Deduplication): Tự động bỏ qua bản sao trùng lặp nội dung 100% (ví dụ file có đuôi (1) hoặc gõ nhầm tên).

Cách chạy độc lập từ Terminal:
    python -m training.scripts.ingest_knowledge
"""

import hashlib
import sys
from pathlib import Path
from typing import Any
from app.config import settings, BASE_DIR
from app.core.vector_store import vector_store
from app.db.database import list_documents, delete_document_record
from app.rag.document_loader import SUPPORTED_EXTENSIONS
from app.rag.rag_pipeline import ingest_file


def _file_content_md5(path: Path) -> str:
    return hashlib.md5(path.read_bytes()).hexdigest()


def sync_knowledge_base_folder(
    folder_path: Path | None = None,
    run_ocr: bool = False,
    force: bool = False,
) -> list[dict[str, Any]]:
    target_dir = folder_path or settings.KNOWLEDGE_BASE_DIR
    target_dir.mkdir(parents=True, exist_ok=True)

    scan_dirs: list[tuple[Path, str]] = [(target_dir, "knowledge_base")]
    pdf_test_dir = BASE_DIR / "PDF_TEST"
    if folder_path is None and pdf_test_dir.exists():
        scan_dirs.append((pdf_test_dir, "PDF_TEST"))

    existing_docs = {d["id"]: d for d in list_documents()}
    chunks_by_doc: dict[str, int] = {}
    for ch in vector_store.get_all_chunks():
        did = ch.get("doc_id", "")
        chunks_by_doc[did] = chunks_by_doc.get(did, 0) + 1

    # Sắp xếp ưu tiên tên file chuẩn trước các bản copy có '(1)' hoặc viết thiếu chữ 'CATALOG'
    all_candidates: list[tuple[Path, str]] = []
    for directory, source_name in scan_dirs:
        for file_path in sorted(
            directory.rglob("*"),
            key=lambda p: ("(1)" in p.name, p.name.startswith("CATALO "), p.name.lower()),
        ):
            if not file_path.is_file():
                continue
            if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                continue
            all_candidates.append((file_path, source_name))

    seen_md5: dict[str, Path] = {}
    indexed_docs: list[dict[str, Any]] = []

    for file_path, source_name in all_candidates:
        doc_id = "doc-" + hashlib.md5(str(file_path.resolve()).encode("utf-8")).hexdigest()[:12]

        # Nếu trong knowledge_base có cả file .pdf và file .xlsx cùng tên (đã bóc tách bảng + ảnh mặt cắt chuẩn),
        # ưu tiên nạp bản .xlsx để tránh trùng lặp dữ liệu và tránh sinh chunk PDF rỗng.
        if (
            source_name == "knowledge_base"
            and file_path.suffix.lower() == ".pdf"
            and file_path.with_suffix(".xlsx").exists()
        ):
            if doc_id in existing_docs or chunks_by_doc.get(doc_id, 0) > 0:
                vector_store.delete_by_doc_id(doc_id)
                delete_document_record(doc_id)
            continue

        content_md5 = _file_content_md5(file_path)

        # Nếu phát hiện bản sao trùng 100% nội dung byte với file đã quét trước đó thì bỏ qua và dọn khỏi DB
        if content_md5 in seen_md5:
            if doc_id in existing_docs or chunks_by_doc.get(doc_id, 0) > 0:
                vector_store.delete_by_doc_id(doc_id)
                delete_document_record(doc_id)
            continue
        seen_md5[content_md5] = file_path

        fsize = file_path.stat().st_size
        old_doc = existing_docs.get(doc_id)
        if (
            not force
            and old_doc
            and old_doc.get("file_size") == fsize
            and chunks_by_doc.get(doc_id, 0) > 0
        ):
            indexed_docs.append(old_doc)
            continue

        print(f" -> Đang nạp [{source_name}] {file_path.name} ...", flush=True)
        doc_info = ingest_file(
            file_path=file_path,
            source_folder=source_name,
            run_ocr=run_ocr,
        )
        indexed_docs.append(doc_info)

    # Đồng bộ cơ sở dữ liệu sản phẩm có cấu trúc (SQLite catalog_products) và chỉ mục hình học (visual_signatures.json)
    from app.rag.technical_matcher import sync_structured_catalog_db
    from app.multimodal.visual_matcher import build_or_load_visual_signatures

    total_products = sync_structured_catalog_db(force=True)
    sigs = build_or_load_visual_signatures(force_rebuild=True)
    print(
        f"Đã đồng bộ {total_products} mã sản phẩm vào bảng SQL catalog_products và {len(sigs)} mẫu hình học mặt cắt.",
        flush=True,
    )
    return indexed_docs


if __name__ == "__main__":
    force_flag = "--force" in sys.argv
    print(f"Đang quét và nạp dữ liệu từ training/knowledge_base & PDF_TEST (force={force_flag}) ...")
    results = sync_knowledge_base_folder(force=force_flag)
    print(f"Đã đồng bộ thành công {len(results)} tài liệu duy nhất vào bộ nhớ Vector:")
    for r in results:
        print(f" - [{r['source_folder']}] {r['filename']} ({r['page_count']} trang, {r['chunk_count']} chunks)")
