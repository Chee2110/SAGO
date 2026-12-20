"""
API quản lý Tài liệu, Catalog, PDF, Word, Excel và Nhận diện Ảnh Mặt Cắt (Giai đoạn 4, 5 & Visual Matcher).
"""

import shutil
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import FileResponse
from app.config import settings
from app.core.vector_store import vector_store
from app.db.database import list_documents, delete_document_record
from app.multimodal.vision_extractor import encode_image_base64
from app.multimodal.ocr_engine import extract_text_from_image
from app.multimodal.visual_matcher import (
    match_profile_by_image,
    build_or_load_visual_signatures,
)
from app.multimodal.drawing_preprocessor import preprocess_pdf_or_image_for_vision
from app.rag.technical_matcher import (
    evaluate_image_technical_evidence,
    sync_structured_catalog_db,
)
from app.rag.document_loader import (
    SUPPORTED_EXTENSIONS,
    load_document,
    render_pdf_first_page_base64,
)
from app.rag.rag_pipeline import ingest_file
from app.rag.reranker import detect_document_tier, TIER_LABELS
from training.scripts.ingest_knowledge import sync_knowledge_base_folder

router = APIRouter(prefix="/api/docs", tags=["Documents & Knowledge Base"])


@router.get("")
def get_all_documents():
    """Liệt kê toàn bộ tài liệu đã nạp vào hệ thống kèm Phân tầng Dữ liệu 3 cấp độ."""
    docs = list_documents()
    enriched_docs = []
    for d in docs:
        tier = detect_document_tier(d.get("filename", ""))
        enriched_docs.append(
            {
                **d,
                "data_tier": tier,
                "tier_label": TIER_LABELS.get(tier, "Tài liệu"),
            }
        )
    return {
        "total_documents": len(enriched_docs),
        "total_chunks": vector_store.count(),
        "knowledge_base_dir": str(settings.KNOWLEDGE_BASE_DIR),
        "documents": enriched_docs,
    }


@router.get("/page-detail")
def get_document_page_detail(
    filename: str = Query(..., description="Tên file tài liệu"),
    page: int = Query(default=1, description="Số trang / khối dữ liệu"),
):
    """Lấy toàn bộ nội dung Markdown & hình ảnh mặt cắt/bản vẽ của 1 trang trích dẫn cụ thể."""
    all_chunks = vector_store.get_all_chunks()
    matched = [
        c
        for c in all_chunks
        if c.get("filename") == filename and int(c.get("page", 1)) == int(page)
    ]
    if not matched:
        matched = [
            c
            for c in all_chunks
            if filename.lower() in c.get("filename", "").lower()
            and int(c.get("page", 1)) == int(page)
        ]

    docs = list_documents()
    doc_rec = next(
        (d for d in docs if d.get("filename") == filename),
        None,
    )
    doc_id = doc_rec["id"] if doc_rec else (matched[0].get("doc_id") if matched else "")
    full_text = "\n\n".join(c.get("text", "") for c in matched) if matched else ""
    return {
        "filename": filename,
        "page": page,
        "doc_id": doc_id,
        "is_pdf": filename.lower().endswith(".pdf"),
        "content": full_text or "Không tìm thấy nội dung trang này.",
    }


@router.get("/view/{doc_id}")
def view_or_download_document(doc_id: str):
    """Mở xem trực tiếp file PDF trên trình duyệt hoặc tải về file Excel/Word gốc."""
    docs = list_documents()
    doc_rec = next((d for d in docs if d.get("id") == doc_id), None)
    if not doc_rec:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài liệu.")

    file_path = Path(doc_rec.get("file_path", ""))
    if not file_path.is_absolute():
        from app.config import BASE_DIR
        file_path = BASE_DIR / file_path
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File gốc không còn tồn tại trên ổ đĩa.")

    ext = file_path.suffix.lower()
    if ext == ".pdf":
        return FileResponse(
            path=str(file_path),
            media_type="application/pdf",
            filename=file_path.name,
            content_disposition_type="inline",
        )
    return FileResponse(
        path=str(file_path),
        filename=file_path.name,
    )


@router.post("/upload")
async def upload_and_index_document(file: UploadFile = File(...)):
    """
    Nhận file đính kèm từ nút + trên Chatbox hoặc trang Library:
    - Lưu file vào ./data/uploads/
    - Nếu là Ảnh (.png/.jpg/.webp): Tự động đối chiếu với 5.065 ảnh mặt cắt trong 25 Catalogue
      (Visual Profile Matcher) để tìm ra Mã hàng hóa, Thương hiệu, Kích thước, Tỉ trọng ngay tức thì,
      đồng thời tạo chuỗi Base64 cho Vision Model (qwen2.5vl:7b).
    - Nếu là PDF/DOCX/XLSX/TXT: Trích xuất nội dung và đánh chỉ mục vào Vector DB (RAG).
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Tên file không hợp lệ.")

    ext = Path(file.filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Định dạng {ext} chưa được hỗ trợ. Hỗ trợ: {', '.join(sorted(SUPPORTED_EXTENSIONS))}",
        )

    settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    dest_path = settings.UPLOAD_DIR / file.filename
    with dest_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    is_image = ext in {".png", ".jpg", ".jpeg", ".webp"}
    base64_image = ""
    extracted_text_preview = ""
    visual_matches = []

    if is_image:
        base64_image = encode_image_base64(dest_path)
        cpu_ocr_text = extract_text_from_image(dest_path, use_vlm_fallback=False)
        visual_matches = match_profile_by_image(dest_path, top_k=4)
        evidence_res = evaluate_image_technical_evidence(
            ocr_text=cpu_ocr_text,
            vlm_description="",
            visual_candidates=visual_matches,
        )
        extracted_text_preview = evidence_res["formatted_report"]
        doc_record = {
            "id": "img-upload",
            "filename": file.filename,
            "page_count": 1,
            "chunk_count": 0,
            "confidence_tier": evidence_res["confidence_tier"],
            "confidence_score": evidence_res["confidence_score"],
        }
    else:
        # Nếu là PDF bản vẽ / đơn hàng ngắn (<= 5 trang), bật OCR cho các trang thiếu chữ (hoặc font CAD SHX)
        is_short_pdf = False
        if ext == ".pdf":
            try:
                import fitz
                with fitz.open(str(dest_path)) as pdf_doc:
                    is_short_pdf = len(pdf_doc) <= 5
            except Exception:
                is_short_pdf = False

        doc_record = ingest_file(dest_path, source_folder="uploads", run_ocr=False)
        pages = load_document(dest_path, run_ocr=False)
        joined = "\n\n".join(
            f"--- Trang {p['page']} ---\n{p['text']}" for p in pages[:5]
        )
        extracted_text_preview = joined[:3500]
        # Bước 1 & Bước 2: Nếu là PDF bản vẽ CAD hoặc đơn hàng ngắn (<= 5 trang), tự động xoay ngang 90° + cắt vùng nét cao 85%
        if ext == ".pdf" and (is_short_pdf or len(joined.strip()) < 600):
            prep = preprocess_pdf_or_image_for_vision(dest_path, dpi=180, max_vision_pages=1)
            base64_image = prep["first_page_b64"]
            first_img_url = prep["page_image_urls"][0] if prep["page_image_urls"] else ""
            if prep["is_cad_drawing"]:
                extracted_text_preview = (
                    f"[CAD_DRAWING_MODE|md5={prep['file_md5']}|file={file.filename}|img={first_img_url}]\n"
                    + extracted_text_preview
                )

    return {
        "document": doc_record,
        "is_image": is_image,
        "base64_image": base64_image,
        "extracted_preview": extracted_text_preview,
        "visual_matches": visual_matches,
    }


@router.post("/sync")
def sync_knowledge_base():
    """Quét thư mục training/knowledge_base/ (Incremental Sync), đồng bộ bảng catalog_products và chữ ký ảnh."""
    indexed = sync_knowledge_base_folder(run_ocr=False, force=False)
    sync_structured_catalog_db(force=True)
    build_or_load_visual_signatures(force_rebuild=True)
    return {
        "synced_count": len(indexed),
        "total_chunks": vector_store.count(),
        "documents": indexed,
    }


@router.delete("/{doc_id}")
def remove_document(doc_id: str):
    """Xóa tài liệu khỏi Database và xóa toàn bộ Vector tương ứng."""
    removed_chunks = vector_store.delete_by_doc_id(doc_id)
    doc = delete_document_record(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Không tìm thấy tài liệu.")
    return {
        "deleted": True,
        "doc_id": doc_id,
        "removed_chunks": removed_chunks,
    }
