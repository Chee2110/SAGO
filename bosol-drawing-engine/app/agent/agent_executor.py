"""
Bộ điều phối AI Agent (Agent Executor - Giai đoạn 6).
Hỗ trợ nhận diện khi nào câu hỏi cần tính toán hoặc tra cứu tài liệu RAG
để tự động bổ sung kết quả từ Tools vào ngữ cảnh trước khi LLM trả lời.
"""

import re
from typing import Any
from app.agent.tools import (
    calculate_expression,
    calculate_aluminum_order_from_context,
    search_knowledge_base,
    list_available_documents,
)
from app.agent.intent_router import run_unified_intent_workflows
from app.core.prompts import get_level_config, DATA_TIER_INSTRUCTIONS
from app.rag.technical_matcher import find_equivalent_profiles


SMALL_TALK_PATTERNS = {
    "hi",
    "hello",
    "hey",
    "alo",
    "xin chào",
    "chào",
    "chào bạn",
    "chào ai",
    "bạn là ai",
    "bạn tên gì",
    "cảm ơn",
    "thank",
    "thanks",
    "ok",
    "oke",
    "tạm biệt",
    "bye",
}

# Các cụm từ hỏi về khả năng / tính năng của chính trợ lý AI Bosol
AI_CAPABILITY_PATTERNS = (
    "bạn có thể",
    "bạn có nhìn",
    "bạn có xem",
    "bạn có đọc",
    "bạn có biết",
    "bạn biết làm",
    "bạn làm được",
    "bạn có chức năng",
    "bạn hỗ trợ",
    "nhìn ảnh để",
    "xem ảnh để",
    "nhận biết hàng hóa",
    "bạn là ai",
    "bạn tên là gì",
    "giới thiệu về bạn",
)

# Các từ khóa chuyên ngành / tên bộ dữ liệu báo hiệu câu hỏi thực sự muốn tra cứu tài liệu
DOMAIN_DOC_KEYWORDS = (
    "catalogue",
    "catalog",
    "bình nam",
    "rolan",
    "blk",
    "euroview",
    "owin",
    "sucogerman",
    "topal",
    "prima",
    "vasco",
    "xingfa",
    "xinfa",
    "đô thành",
    "class a",
    "quang thịnh",
    "queenviet",
    "seaaluk",
    "việt pháp",
    "yangli",
    "yongxing",
    "eurohouse",
    "katashi",
    "soco",
    "maxpro",
    "nam hải",
    "pmi",
    "pma",
    "anode",
    "ninh bình",
    "bản vẽ",
    "đơn hàng",
    "báo giá",
    "mặt cắt",
    "tỉ trọng",
    "lốc vòm",
    "uốn vòm",
    "khung bao",
    "cánh cửa",
    "đố động",
    "nẹp kính",
    "thanh nhôm",
    "mã nhôm",
    "mã hàng",
    "hệ nhôm",
    "tối ưu cắt",
    "phương án cắt",
    "phiếu cắt",
    "tồn kho",
    "nhà cung cấp",
    "giá thành",
    "lợi nhuận",
    "phụ kiện",
    "công nợ",
    "đối chiếu",
    "dung sai",
)


def _should_skip_rag(user_query: str, mode: str, active_doc_id: str | None) -> bool:
    """Bỏ qua tra cứu RAG đối với các câu chào hỏi xã giao hoặc câu hỏi về tính năng của AI."""
    if mode == "research" or active_doc_id:
        return False
    q_lower = user_query.lower().strip()
    cleaned = re.sub(r"[^\w\s]", "", q_lower).strip()
    if not cleaned:
        return True
    if cleaned in SMALL_TALK_PATTERNS:
        return True
    words = cleaned.split()
    has_digit = any(any(ch.isdigit() for ch in w) for w in words)
    has_domain_kw = any(kw in q_lower for kw in DOMAIN_DOC_KEYWORDS)

    if len(words) <= 3 and not has_digit and not has_domain_kw:
        if any(greet in cleaned for greet in ("chào", "hello", "hi", "hey", "alo", "cảm ơn", "ok")):
            return True

    # Nếu người dùng đang hỏi về khả năng / tính năng của Bosol và không chứa mã số hay tên tài liệu cụ thể
    if not has_digit and not has_domain_kw:
        if any(pat in q_lower for pat in AI_CAPABILITY_PATTERNS):
            return True

    return False


def enrich_query_with_agent_tools(
    user_query: str,
    mode: str = "default",
    active_doc_id: str | None = None,
) -> tuple[str, list[dict[str, Any]]]:
    """
    Tự động chạy RAG / Calculator Tool khi phát hiện nhu cầu tra cứu tài liệu hoặc chế độ Deep Research.
    Trả về (extra_context_for_prompt, citations).
    """
    citations: list[dict[str, Any]] = []
    extra_parts: list[str] = []

    # 1. Tự động kiểm tra nếu trong câu hỏi có phép tính rõ ràng (ví dụ: 125 * 34)
    math_match = re.search(
        r"(\d+(?:\.\d+)?\s*[\+\-\*\/]\s*\d+(?:\.\d+)?(?:\s*[\+\-\*\/]\s*\d+(?:\.\d+)?)*)",
        user_query,
    )
    if math_match:
        expr = math_match.group(1)
        calc_res = calculate_expression(expr)
        extra_parts.append(f"[CÔNG CỤ TÍNH TOÁN PYTHON]: {calc_res}")

    # 2. Chỉ tra cứu RAG & chạy các Workflow 6 Module khi câu hỏi liên quan đến nghiệp vụ (bỏ qua câu chào hỏi xã giao)
    if not _should_skip_rag(user_query, mode, active_doc_id):
        active_labels, intent_outputs = run_unified_intent_workflows(user_query)
        if intent_outputs:
            extra_parts.append(
                f"[BỘ ĐỊNH TUYẾN Ý ĐỊNH TỰ ĐỘNG — MODULE KÍCH HOẠT: {' | '.join(active_labels)}]"
            )
            extra_parts.extend(intent_outputs)

        equiv_table = find_equivalent_profiles(user_query)
        if equiv_table:
            extra_parts.append(equiv_table)

        level_cfg = get_level_config(mode)
        top_k_val = int(level_cfg.get("top_k", 4))
        docs = list_available_documents()
        if docs or mode == "research" or active_doc_id:
            rag_res = search_knowledge_base(user_query, top_k=top_k_val)
            if rag_res["context"]:
                citations = rag_res["citations"]
                dominant_tier = (
                    citations[0].get("data_tier", "catalog") if citations else "catalog"
                )
                tier_guide = DATA_TIER_INSTRUCTIONS.get(dominant_tier, "")
                order_calc = calculate_aluminum_order_from_context(
                    user_query, rag_res["context"]
                )
                if order_calc:
                    extra_parts.append(order_calc)
                extra_parts.append(
                    f"{tier_guide}\n"
                    "DỮ LIỆU THAM KHẢO TỪ KHO TÀI LIỆU / CATALOGUE NỘI BỘ:\n"
                    "- Nếu câu hỏi của người dùng đang hỏi về mã hàng, vật tư, kích thước, bản vẽ hoặc đơn hàng có trong dữ liệu dưới đây: Hãy ưu tiên sử dụng chính xác số liệu này, ghi rõ [Nguồn: Tên file - Trang X], và BẮT BUỘC giữ nguyên thẻ ![...](/static/catalog_images/...) nếu có ảnh mặt cắt hoặc ảnh bản vẽ của mục được hỏi.\n"
                    "- Nếu câu hỏi của người dùng là câu hỏi kiến thức chung, giao tiếp hoặc không liên quan đến các tài liệu dưới đây: Hãy BỎ QUA dữ liệu tham khảo này và trả lời trực tiếp câu hỏi của người dùng một cách tự nhiên, tuyệt đối không nói 'Dựa trên thông tin bạn cung cấp'.\n\n"
                    + rag_res["context"]
                )

    return "\n\n".join(extra_parts), citations

