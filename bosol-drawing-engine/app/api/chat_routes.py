"""
API Hội thoại, Quản lý Phiên Chat (Sessions), Lịch sử Chat & Streaming Ollama (Giai đoạn 1, 2, 4, 5, 6).
"""

import json
from typing import Any
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from app.config import settings
from app.core.ollama_client import ollama_client
from app.core.prompts import get_system_prompt, get_level_config
from app.core.vector_store import vector_store
from app.db.database import (
    create_session,
    list_sessions,
    get_session,
    update_session,
    delete_session,
    add_message,
    delete_last_assistant_message,
    list_documents,
)
from app.agent.agent_executor import enrich_query_with_agent_tools
from app.multimodal.vision_extractor import (
    stream_vision_chat,
    extract_technical_evidence_with_vlm,
)
from app.multimodal.visual_matcher import match_profile_by_image
from app.rag.technical_matcher import evaluate_image_technical_evidence
from app.agent.drawing_to_order_engine import (
    extract_cad_drawing_with_vlm,
    build_complete_product_and_order_sheet,
)
import base64

router = APIRouter(prefix="/api", tags=["Chat & Ollama"])


class SessionCreateRequest(BaseModel):
    title: str = "New Chat"
    model: str | None = None
    mode: str = "default"
    system_prompt: str = ""


class SessionUpdateRequest(BaseModel):
    title: str | None = None
    system_prompt: str | None = None
    pinned: bool | None = None
    model: str | None = None
    mode: str | None = None


class ChatStreamRequest(BaseModel):
    session_id: str | None = None
    prompt: str
    model: str | None = None
    mode: str = "default"
    system_prompt: str | None = None
    temperature: float | None = None
    attachments: list[dict[str, Any]] = Field(default_factory=list)
    base64_images: list[str] = Field(default_factory=list)
    attached_text_context: str = ""
    regenerate: bool = False


@router.get("/health")
def health_check():
    """Kiểm tra trạng thái kết nối Ollama, danh sách model và thống kê kho tài liệu."""
    info = ollama_client.check_health()
    info["total_documents"] = len(list_documents())
    info["total_chunks"] = vector_store.count()
    return info


# ============================================================
# QUẢN LÝ PHIÊN CHAT (SESSIONS CRUD)
# ============================================================

@router.get("/sessions")
def api_list_sessions(q: str = Query(default="", description="Từ khóa tìm kiếm lịch sử")):
    return {"sessions": list_sessions(search_query=q)}


@router.post("/sessions")
def api_create_session(req: SessionCreateRequest):
    sess = create_session(
        title=req.title,
        model=req.model or settings.OLLAMA_LLM_MODEL,
        mode=req.mode,
        system_prompt=req.system_prompt,
    )
    return sess


@router.get("/sessions/{session_id}")
def api_get_session(session_id: str):
    sess = get_session(session_id)
    if not sess:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên hội thoại.")
    return sess


@router.patch("/sessions/{session_id}")
def api_update_session(session_id: str, req: SessionUpdateRequest):
    sess = update_session(
        session_id=session_id,
        title=req.title,
        system_prompt=req.system_prompt,
        pinned=req.pinned,
        model=req.model,
        mode=req.mode,
    )
    if not sess:
        raise HTTPException(status_code=404, detail="Không tìm thấy phiên hội thoại.")
    return sess


@router.delete("/sessions/{session_id}")
def api_delete_session(session_id: str):
    ok = delete_session(session_id)
    return {"deleted": ok, "session_id": session_id}


# ============================================================
# STREAMING CHAT (HỖ TRỢ ĐA PHIÊN, RAG, VISION VLM, AGENT TOOLS)
# ============================================================

@router.post("/chat/stream")
def chat_stream_endpoint(req: ChatStreamRequest):
    """
    Luồng xử lý toàn diện khi người dùng gửi tin nhắn:
    1. Tạo mới hoặc lấy phiên chat (Session) trong SQLite DB.
    2. Lưu tin nhắn của người dùng (trừ khi đang bấm Regenerate).
    3. Tự động chạy Agent Tools & RAG Hybrid Search (nếu có tài liệu hoặc bật Deep Research).
    4. Tự động chuyển sang Vision Model (qwen2.5vl:7b) nếu có ảnh đính kèm.
    5. Stream từng chữ về giao diện và lưu câu trả lời hoàn chỉnh vào DB.
    """
    selected_model = req.model or settings.OLLAMA_LLM_MODEL

    # 1. Đảm bảo có session_id hợp lệ
    session = get_session(req.session_id) if req.session_id else None
    if not session:
        short_title = req.prompt.strip().split("\n")[0][:46] or "New Chat"
        session = create_session(
            title=short_title,
            model=selected_model,
            mode=req.mode,
            system_prompt=req.system_prompt or "",
        )
    session_id = session["id"]

    # 2. Xử lý Regenerate hoặc thêm tin nhắn mới của User
    if req.regenerate:
        delete_last_assistant_message(session_id)
        session = get_session(session_id) or session
    else:
        add_message(
            session_id=session_id,
            role="user",
            content=req.prompt,
            attachments=req.attachments,
        )
        session = get_session(session_id) or session

    # 3. Chuẩn bị System Prompt & Ngữ cảnh bổ sung từ RAG / File đính kèm
    custom_sys = (req.system_prompt or session.get("system_prompt") or "").strip()
    base_sys = get_system_prompt(req.mode)
    final_system_prompt = f"{base_sys}\n\n{custom_sys}".strip() if custom_sys else base_sys

    rag_context, citations = enrich_query_with_agent_tools(
        user_query=req.prompt,
        mode=req.mode,
    )

    # Xây dựng danh sách messages với Sliding Window (tối đa 14 tin nhắn gần nhất)
    history_msgs = session.get("messages", [])[-14:]
    ollama_messages: list[dict[str, Any]] = [
        {"role": "system", "content": final_system_prompt}
    ]

    for m in history_msgs[:-1]:
        ollama_messages.append({"role": m["role"], "content": m["content"]})

    # Ghép ngữ cảnh File đính kèm trực tiếp + Kết quả OCR + Vision AI + Đối chiếu Thông số Catalogue
    last_user_content = req.prompt
    context_sections: list[str] = []
    has_images = len(req.base64_images) > 0
    att_ctx = req.attached_text_context.strip()
    cad_direct_report: str = ""

    # Hỗ trợ cả khi người dùng bấm nút Regenerate (Tạo lại) trên tin nhắn có đính kèm file Bản vẽ PDF
    last_msg_atts = (
        history_msgs[-1].get("attachments", [])
        if history_msgs and history_msgs[-1].get("role") == "user"
        else []
    )
    if not "[CAD_DRAWING_MODE|" in att_ctx and last_msg_atts:
        att_fname = last_msg_atts[0].get("filename", "")
        cand_path = settings.UPLOAD_DIR / att_fname if att_fname else None
        if cand_path and cand_path.exists() and cand_path.suffix.lower() == ".pdf":
            from app.multimodal.drawing_preprocessor import preprocess_pdf_or_image_for_vision
            prep_check = preprocess_pdf_or_image_for_vision(cand_path, dpi=160, max_vision_pages=1)
            if prep_check["is_cad_drawing"]:
                has_images = True
                f_url = prep_check["page_image_urls"][0] if prep_check["page_image_urls"] else ""
                att_ctx = f"[CAD_DRAWING_MODE|md5={prep_check['file_md5']}|file={att_fname}|img={f_url}]\n{att_ctx}"

    if has_images:
        # Kiểm tra nếu file đính kèm là Bản vẽ kỹ thuật CAD (PDF hoặc Ảnh bản vẽ) -> Chạy Pipeline 6 Bước Bản vẽ -> Đơn hàng
        if "[CAD_DRAWING_MODE|" in att_ctx:
            import re as _re
            from app.multimodal.drawing_preprocessor import preprocess_pdf_or_image_for_vision
            from training.scripts.ingest_drawing_pairs import _load_vlm_cache, _save_vlm_cache

            m_meta = _re.search(
                r"\[CAD_DRAWING_MODE\|md5=([^\|]*)\|file=([^\|]*)\|img=([^\]]*)\]",
                att_ctx,
            )
            f_md5 = m_meta.group(1) if m_meta else ""
            f_name = m_meta.group(2) if m_meta else ""
            f_img = m_meta.group(3) if m_meta else ""

            vlm_cache = _load_vlm_cache()
            up_path = settings.UPLOAD_DIR / f_name if f_name else None
            if up_path and up_path.exists():
                prep = preprocess_pdf_or_image_for_vision(
                    up_path, dpi=160, max_vision_pages=3
                )
                all_img_urls = prep["page_image_urls"]
                page_texts: list[str] = []
                for p_idx, b64_crop in enumerate(prep["vision_crop_b64_list"], start=1):
                    ckey = f"upload_{f_md5}_p{p_idx}"
                    ptxt = vlm_cache.get(ckey, "")
                    if not ptxt:
                        ptxt = extract_cad_drawing_with_vlm(base64.b64decode(b64_crop))
                        if ptxt and not ptxt.startswith("[Lỗi"):
                            vlm_cache[ckey] = ptxt
                            _save_vlm_cache(vlm_cache)
                    page_texts.append(f"**[Trang {p_idx}]:**\n{ptxt}")
                vlm_drawing_txt = "\n\n".join(page_texts)
            else:
                all_img_urls = [f_img] if f_img else []
                vlm_drawing_txt = extract_cad_drawing_with_vlm(
                    base64.b64decode(req.base64_images[0])
                )

            att_ctx = build_complete_product_and_order_sheet(
                vlm_drawing_text=vlm_drawing_txt,
                file_md5=f_md5,
                filename=f_name,
                image_urls=all_img_urls,
            )
            # Bỏ 2 dòng chỉ thị nội bộ ở đầu để hiển thị trực tiếp bản thông tin hàng hóa hoàn chỉnh
            clean_lines = [
                ln
                for ln in att_ctx.splitlines()
                if not ln.startswith("[BÁO CÁO BÓC TÁCH")
                and not ln.startswith("BẮT BUỘC TRÌNH BÀY")
            ]
            cad_direct_report = "\n".join(clean_lines).strip()

            # Chạy thêm plugin YOLOv11m-obb nếu khả dụng (máy RTX 5050); VPS tự bỏ qua 0ms
            try:
                from app.multimodal.drawing_preprocessor import STATIC_IMG_DIR
                from app.multimodal.yolo_obb_plugin import detect_drawing_regions_obb

                obb_target = None
                if up_path and up_path.exists() and up_path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}:
                    obb_target = up_path
                elif all_img_urls:
                    cand = STATIC_IMG_DIR / Path(all_img_urls[0]).name
                    if cand.exists():
                        obb_target = cand
                if obb_target is not None:
                    obb_res = detect_drawing_regions_obb(obb_target, file_md5=f_md5 or "chat")
                    if obb_res.get("enabled") and obb_res.get("regionCount", 0) > 0:
                        sp = [f"{k}: {v}" for k, v in (obb_res.get("regionSummaryVi") or {}).items()]
                        cad_direct_report += (
                            f"\n\n**Nhận diện vùng bản vẽ (YOLOv11m-obb):** Phát hiện **{obb_res['regionCount']}** vùng kỹ thuật ({', '.join(sp)})"
                        )
                        if obb_res.get("overlayUrl"):
                            cad_direct_report += f"\n\n![Khung nhận diện vùng bản vẽ]({obb_res['overlayUrl']})"
            except Exception:
                pass
        else:
            # Nếu là ảnh chụp mặt cắt thanh nhôm: Chạy OCR + Vision AI + Đối chiếu thông số 3 mức (Confidence Gate)
            is_already_high = "MỨC ĐỘ BẰNG CHỨNG: HIGH" in att_ctx
            if not is_already_high:
                vlm_desc = extract_technical_evidence_with_vlm(req.base64_images[0])
                raw_img_bytes = base64.b64decode(req.base64_images[0])
                vis_cands = match_profile_by_image(raw_img_bytes, top_k=4)
                ev_result = evaluate_image_technical_evidence(
                    ocr_text="",
                    vlm_description=vlm_desc,
                    visual_candidates=vis_cands,
                )
                att_ctx = ev_result["formatted_report"]
                if vlm_desc:
                    extra_rag_ctx, extra_cits = enrich_query_with_agent_tools(
                        user_query=f"{req.prompt}\n{vlm_desc}",
                        mode=req.mode,
                    )
                    if extra_rag_ctx.strip():
                        att_ctx += f"\n\n{extra_rag_ctx.strip()}"
                    if extra_cits and not citations:
                        citations = extra_cits

    if att_ctx:
        context_sections.append(att_ctx)
    if rag_context.strip():
        context_sections.append(rag_context.strip())

    if context_sections:
        joined_ctx = "\n\n---\n\n".join(context_sections)
        last_user_content = (
            f"[NGỮ CẢNH HỆ THỐNG TỰ ĐỘNG TRA CỨU - CHỈ SỬ DỤNG NẾU LIÊN QUAN TRỰC TIẾP ĐẾN CÂU HỎI]:\n\n{joined_ctx}\n\n"
            f"---\nCâu hỏi của người dùng: {req.prompt}"
        )

    ollama_messages.append({"role": "user", "content": last_user_content})

    # 4. Stream phản hồi từ Ollama (sử dụng qwen2.5:7b tổng hợp từ Báo cáo Bằng chứng Kỹ thuật đã trích xuất, hoặc dùng trực tiếp model Vision nếu người dùng chọn model vl)
    use_direct_vlm_stream = has_images and ("vl" in selected_model.lower())

    def event_generator():
        # Gửi metadata đầu tiên (session_id & citations nếu có)
        meta_payload = {
            "session_id": session_id,
            "session_title": session.get("title", "New Chat"),
            "citations": citations,
        }
        yield f"data: {json.dumps(meta_payload, ensure_ascii=False)}\n\n"

        accumulated_answer: list[str] = []
        try:
            if cad_direct_report:
                # Xuất trực tiếp Bản thông tin hàng hóa & Dự trù đơn hàng đã tính toán bằng Python + Vision AI
                # (Tránh nạp đồng thời 2 model 7B gây tràn VRAM HTTP 500 và giữ nguyên 100% số liệu + ảnh mặt cắt)
                stream_iter = iter([cad_direct_report])
            elif use_direct_vlm_stream:
                vision_model = (
                    selected_model
                    if "vl" in selected_model.lower()
                    else settings.OLLAMA_VISION_MODEL
                )
                stream_iter = stream_vision_chat(
                    messages=ollama_messages,
                    base64_images=req.base64_images,
                    model=vision_model,
                )
            else:
                level_cfg = get_level_config(req.mode)
                effective_temp = (
                    req.temperature
                    if req.temperature is not None
                    else float(level_cfg.get("temperature", 0.2))
                )
                stream_iter = ollama_client.chat_stream(
                    messages=ollama_messages,
                    model=selected_model,
                    temperature=effective_temp,
                    think=bool(level_cfg.get("think", False)),
                )

            for chunk in stream_iter:
                accumulated_answer.append(chunk)
                yield f"data: {json.dumps({'content': chunk}, ensure_ascii=False)}\n\n"

            full_text = "".join(accumulated_answer).strip()
            if full_text:
                add_message(
                    session_id=session_id,
                    role="assistant",
                    content=full_text,
                    citations=citations,
                )
            yield "data: [DONE]\n\n"
        except Exception as e:
            err_msg = f"Lỗi kết nối Ollama: {e}"
            yield f"data: {json.dumps({'error': err_msg}, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
