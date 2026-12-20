"""
Module Xếp hạng kết quả tìm kiếm (Reranker - Giai đoạn 4 & Nâng cấp Đa Hãng / Lọc Thông Số).
Hỗ trợ:
1. Phân loại tài liệu 3 cấp độ (Catalogue, Bản vẽ, Đơn hàng).
2. Định tuyến 25 Thương hiệu Nhôm (Multi-Brand Router).
3. Lọc theo Thông số kỹ thuật số học: Khoảng Tỉ trọng (kg/m), Độ dày (mm), Kích thước.
4. Thưởng điểm khớp chính xác Mã hàng đơn & Mã hàng kép (EU - D3303-1.8, 65 701A, R60-01...).
"""

import re
from typing import Any


TIER_LABELS: dict[str, str] = {
    "catalog": "Cấp 1: Catalogue",
    "drawing": "Cấp 2: Bản vẽ",
    "order": "Cấp 3: Đơn hàng",
}

# Danh sách hư từ / từ giao tiếp phổ biến tiếng Việt không mang ý nghĩa định danh tài liệu
VI_STOPWORDS: set[str] = {
    "là", "và", "của", "có", "không", "ko", "khong", "được", "duoc", "cho", "với", "voi",
    "các", "những", "này", "đó", "ấy", "thì", "mà", "nhưng", "hoặc", "hay", "về", "ve",
    "trong", "ngoài", "trên", "dưới", "từ", "đến", "khi", "nếu", "để", "de", "theo", "tại",
    "bởi", "vì", "do", "ra", "vào", "lên", "xuống", "đi", "lại", "rồi", "nữa", "cũng",
    "đã", "đang", "sẽ", "vẫn", "chỉ", "rất", "quá", "lắm", "nhiều", "ít", "một", "hai",
    "bạn", "ban", "tôi", "toi", "mình", "minh", "anh", "chị", "em", "ai", "gì", "gi",
    "nào", "nao", "sao", "đâu", "dau", "bao", "nhiêu", "nhieu", "thế", "the", "như", "nhu",
    "vậy", "vay", "nhé", "nhe", "nha", "ạ", "à", "ờ", "ừ", "hả", "hở", "chứ", "nhỉ",
    "biết", "biet", "nhìn", "nhin", "xem", "thấy", "thay", "hiểu", "hieu", "nói", "noi",
    "hỏi", "hoi", "trả", "lời", "giúp", "giup", "làm", "lam", "thể", "cách", "cach",
    "nhận", "nhan", "cần", "can", "muốn", "muon", "hãy", "ơi", "oi", "tìm", "tim",
    "so", "sánh", "sanh", "giữa", "giua", "hãng", "hang", "loại", "loai", "khoảng",
}

# Các từ xuất hiện ở tiêu đề cột của mọi bảng Catalogue (không dùng làm từ khóa đơn lẻ để kích hoạt RAG)
GENERIC_HEADER_WORDS: set[str] = {
    "hàng", "hóa", "hình", "ảnh", "tên", "mã", "trang", "nguồn", "thương", "hiệu",
    "nhôm", "thanh", "cây", "rộng", "cao", "dày", "tỉ", "trọng", "kích", "thước", "thông", "số",
}

# Bản đồ ánh xạ Thương hiệu Nhôm sang từ khóa nhận diện tên file Catalogue
BRAND_FILE_MAP: list[tuple[str, tuple[str, ...], tuple[str, ...]]] = [
    ("bình nam", ("bình nam", "binh nam"), ("bình nam",)),
    ("rolan", ("rolan",), ("rolan",)),
    ("blk", ("blk",), ("blk",)),
    ("euroview", ("euroview", "euro view"), ("euroview",)),
    ("owin", ("owin",), ("owin",)),
    ("sucogerman", ("sucogerman", "suco german"), ("sucogerman",)),
    ("prima", ("prima",), ("prima",)),
    ("topal", ("topal", "austdoor"), ("topal",)),
    ("vasco", ("vasco",), ("vasco",)),
    ("xingfa", ("xingfa", "xinfa", "xf ", "xf55", "xf93", "nhôm xf"), ("xinfa", "xingfa")),
    ("anode", ("anode",), ("anode",)),
    ("đô thành", ("đô thành", "do thanh", "grando"), ("đô thành",)),
    ("class a", ("class a", "classa"), ("class a",)),
    ("maxpro", ("maxpro", "maxpro.jp"), ("maxpro",)),
    ("nam hải", ("nam hải", "nam hai"), ("nam hai", "nam hải")),
    ("pmi", ("pmi",), ("pmi",)),
    ("pma", ("pma",), ("pma",)),
    ("quang thịnh", ("quang thịnh", "quang thinh"), ("quang thinh",)),
    ("queenviet", ("queenviet", "queen việt", "queen viet"), ("queenviet",)),
    ("seaaluk", ("seaaluk", "seaaluck", "sea aluk"), ("seaaluk",)),
    ("việt pháp", ("việt pháp", "viet phap"), ("viet phap",)),
    ("yangli", ("yangli", "yang li"), ("yangli",)),
    (
        "yongxing",
        ("yongxing", "vĩnh hưng", "vinh hung", "nhôm yx", "catalogue yx", "yx55", "yx93", "yx65", "yx50"),
        ("catalogue yx", "yongxing", "yx-", "yx55", "soco"),
    ),
    ("eurohouse", ("eurohouse", "euro house", "r18"), ("eurohouse",)),
    ("katashi", ("katashi",), ("katashi",)),
    (
        "soco",
        ("soco", "soco65", "soco 65", "soco80", "soco94", "soco100", "soco120", "soco180"),
        ("soco",),
    ),
]


def detect_requested_brands(query: str) -> list[tuple[str, tuple[str, ...]]]:
    """
    Nhận diện danh sách các hãng nhôm được người dùng nhắc tới trong câu hỏi.
    Trả về list [(brand_name, (file_substrings...))].
    """
    q = (query or "").lower()
    matched: list[tuple[str, tuple[str, ...]]] = []
    for canonical, query_aliases, file_subs in BRAND_FILE_MAP:
        if any(alias in q for alias in query_aliases):
            matched.append((canonical, file_subs))
    return matched


def detect_document_tier(filename: str, text: str = "") -> str:
    """
    Phân loại tài liệu vào 3 Cấp độ Dữ liệu:
    - 'catalog' (Cấp 1: Catalogue & Thông số vật tư)
    - 'drawing' (Cấp 2: Bản vẽ sản xuất & Kỹ thuật)
    - 'order'   (Cấp 3: Đơn hàng, Dự án & Báo giá)
    """
    fn = (filename or "").lower()
    txt = (text or "")[:400].lower()
    if any(k in fn for k in ("catalog", "catalo", ".xlsx", ".csv", "hệ xf", "mặt cắt", "soco65")):
        return "catalog"
    if any(
        k in fn
        for k in (
            "donhang",
            "don_hang",
            "đơn hàng",
            "bao_gia",
            "báo giá",
        )
    ) or re.search(r"\b(?:da|dh|[a-z])\d{4,5}[a-z]?\b", fn):
        return "order"
    if any(k in txt for k in ("đơn hàng", "tổng tiền thanh toán", "thuế vat")):
        return "order"
    return "drawing"


def detect_query_tier(query: str) -> str | None:
    """Nhận diện xem câu hỏi đang nhắm vào tầng dữ liệu nào (catalog / drawing / order)."""
    q = (query or "").lower()
    if any(
        k in q
        for k in (
            "đơn hàng",
            "báo giá",
            "thành tiền",
            "thanh toán",
            "khách hàng",
            "thuế vat",
        )
    ) or re.search(r"\b(?:da|dh)\d{4,5}\b", q):
        return "order"
    if any(
        k in q
        for k in (
            "bản vẽ",
            "lốc vòm",
            "uốn vòm",
            "dung sai",
            "bán kính",
        )
    ):
        return "drawing"
    if detect_requested_brands(q) or any(
        k in q
        for k in (
            "catalogue",
            "catalog",
            "tỉ trọng",
            "mặt cắt",
            "r60",
            "eu55",
            "d33",
            "m33",
            "mã",
        )
    ):
        return "catalog"
    return None


def extract_numeric_filters(query: str) -> dict[str, tuple[float, float] | None]:
    """
    Trích xuất điều kiện lọc số học từ câu hỏi:
    - weight_range: khoảng Tỉ trọng (kg/m), ví dụ 'tỉ trọng từ 1.2 đến 1.5' hoặc 'tỉ trọng 1.25'
    - thickness_range: khoảng Độ dày (mm), ví dụ 'dày 2.0mm', 'độ dày từ 1.4 đến 2.0'
    """
    q = (query or "").lower().replace(",", ".")
    weight_range: tuple[float, float] | None = None
    thickness_range: tuple[float, float] | None = None

    # 1. Khoảng tỉ trọng: 'tỉ trọng từ X đến Y' hoặc 'tỉ trọng X - Y'
    w_range_m = re.search(
        r"(?:tỉ\s*trọng|trọng\s*lượng|nặng)\s*(?:từ|khoảng)?\s*(\d+(?:\.\d+)?)\s*(?:đến|tới|-|~)\s*(\d+(?:\.\d+)?)",
        q,
    )
    if w_range_m:
        v1, v2 = float(w_range_m.group(1)), float(w_range_m.group(2))
        weight_range = (min(v1, v2), max(v1, v2))
    else:
        w_single_m = re.search(
            r"(?:tỉ\s*trọng)\s*(?:là|khoảng|bằng|=)?\s*(\d+(?:\.\d+)?)",
            q,
        )
        if w_single_m:
            val = float(w_single_m.group(1))
            tol = 0.08 if "khoảng" in q else 0.03
            weight_range = (max(0.01, val - tol), val + tol)

    # 2. Khoảng độ dày: 'dày từ X đến Y' hoặc 'dày X mm'
    t_range_m = re.search(
        r"(?:độ\s*dày|dày)\s*(?:từ|khoảng)?\s*(\d+(?:\.\d+)?)\s*(?:đến|tới|-|~)\s*(\d+(?:\.\d+)?)",
        q,
    )
    if t_range_m:
        v1, v2 = float(t_range_m.group(1)), float(t_range_m.group(2))
        thickness_range = (min(v1, v2), max(v1, v2))
    else:
        t_single_m = re.search(
            r"(?:độ\s*dày|dày)\s*(?:là|khoảng|=)?\s*(\d+(?:\.\d+)?)\s*(?:mm|ly|li)?\b",
            q,
        )
        if t_single_m:
            val = float(t_single_m.group(1))
            if 0.4 <= val <= 15.0:
                tol = 0.15 if "khoảng" in q else 0.05
                thickness_range = (val - tol, val + tol)

    return {
        "weight_range": weight_range,
        "thickness_range": thickness_range,
    }


def _chunk_matches_numeric_filters(
    text: str,
    weight_range: tuple[float, float] | None,
    thickness_range: tuple[float, float] | None,
) -> int:
    """Đếm số dòng sản phẩm trong chunk thỏa mãn điều kiện lọc Tỉ trọng và Độ dày."""
    if not weight_range and not thickness_range:
        return 0

    matched_rows = 0
    for line in text.split("\n"):
        line_s = line.strip()
        if not line_s.startswith("|") or "---" in line_s or "Mã hàng hóa" in line_s:
            continue
        cells = [c.strip() for c in line_s.strip("|").split("|")]
        if len(cells) < 8:
            continue

        dims_str = cells[6].replace(",", ".")
        weight_str = cells[7].replace(",", ".")

        w_ok = True
        if weight_range:
            w_nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", weight_str)]
            w_ok = any(weight_range[0] <= wn <= weight_range[1] for wn in w_nums)

        t_ok = True
        if thickness_range:
            # Kích thước thường có dạng '55 x 50 x 1.4' hoặc độ dày nằm ở số cuối cùng trong cột Kích thước hoặc Mã hàng
            d_nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", dims_str)]
            code_nums = [float(x) for x in re.findall(r"\d+\.\d+", cells[2].replace(",", "."))]
            candidates = (d_nums[-1:] if d_nums else []) + code_nums
            t_ok = any(thickness_range[0] <= tn <= thickness_range[1] for tn in candidates)

        if w_ok and t_ok:
            matched_rows += 1

    return matched_rows


def _normalize_code(s: str) -> str:
    """Chuẩn hóa chuỗi để so khớp mã hàng bất kể khoảng trắng quanh dấu gạch ngang."""
    return re.sub(r"\s*-\s*", "-", s.lower().strip())


def rerank_candidates(
    query: str,
    candidates: list[dict[str, Any]],
    top_k: int = 5,
) -> list[dict[str, Any]]:
    """
    Xếp hạng lại danh sách ứng viên kết hợp giữa:
    1. Điểm ngữ nghĩa Vector (vector_score)
    2. Điểm từ khóa BM25 (bm25_score)
    3. Điểm khớp cụm từ / mã hiệu chính xác (exact code / phrase match bonus)
    4. Điểm khớp Thương hiệu (Multi-Brand Router) & Phân tầng Dữ liệu 3 cấp độ
    5. Điểm khớp Thông số kỹ thuật số học (Tỉ trọng / Độ dày)
    """
    if not candidates:
        return []

    q_lower = query.lower().strip()
    q_norm = _normalize_code(q_lower)
    target_tier = detect_query_tier(q_lower)
    requested_brands = detect_requested_brands(q_lower)
    num_filters = extract_numeric_filters(q_lower)
    weight_range = num_filters["weight_range"]
    thickness_range = num_filters["thickness_range"]
    has_numeric_filter = bool(weight_range or thickness_range)

    all_q_tokens = [t for t in re.findall(r"\w+", q_lower) if len(t) >= 2]
    q_tokens = [t for t in all_q_tokens if t not in VI_STOPWORDS]
    specific_tokens = [t for t in q_tokens if t not in GENERIC_HEADER_WORDS]

    code_tokens = [t for t in all_q_tokens if any(ch.isdigit() for ch in t)]
    compound_codes = [
        _normalize_code(m)
        for m in re.findall(r"[a-z0-9]+(?:\s*-\s*[a-z0-9.]+)+", q_lower)
        if any(ch.isdigit() for ch in m)
    ]
    space_codes = [
        re.sub(r"\s+", " ", m.strip())
        for m in re.findall(r"\b\d{2,3}\s+[0-9]{3,4}[a-z0-9]*\b", q_lower)
    ]
    compound_codes.extend(space_codes)

    reranked: list[dict[str, Any]] = []
    for item in candidates:
        fname = item.get("filename", "")
        fname_lower = fname.lower()
        text_raw = item.get("text", "")
        text_lower = text_raw.lower()
        text_norm = _normalize_code(text_lower)
        vec_score = float(item.get("vector_score", 0.0))
        bm25_score = float(item.get("bm25_score", 0.0))

        doc_tier = detect_document_tier(fname, text_raw)
        tier_bonus = 0.25 if (target_tier and doc_tier == target_tier and (specific_tokens or has_numeric_filter)) else 0.0

        # Thưởng điểm nếu khớp đúng file của Thương hiệu được hỏi
        brand_bonus = 0.0
        matched_brand_name = ""
        if requested_brands:
            for b_name, f_subs in requested_brands:
                if any(sub in fname_lower for sub in f_subs):
                    brand_bonus = 1.15
                    matched_brand_name = b_name
                    break

        matched_specific = sum(1 for t in specific_tokens if t in text_lower)
        coverage = (matched_specific / len(specific_tokens)) if specific_tokens else 0.0

        code_bonus = sum(0.45 for c in code_tokens if re.search(rf"\b{re.escape(c)}\b", text_lower))
        compound_bonus = sum(
            2.5 for cc in compound_codes if re.search(rf"(?<![a-z0-9.]){re.escape(cc)}(?![a-z0-9.])", text_norm)
        )
        phrase_bonus = (
            0.35
            if (len(q_norm) > 5 and specific_tokens and q_norm in text_norm)
            else 0.0
        )

        # Kiểm tra khớp điều kiện lọc Tỉ trọng / Độ dày (Feature 8)
        spec_matches = _chunk_matches_numeric_filters(text_raw, weight_range, thickness_range)
        spec_bonus = min(1.8, spec_matches * 0.75) if spec_matches > 0 else 0.0

        if (
            code_bonus == 0.0
            and compound_bonus == 0.0
            and matched_specific == 0
            and brand_bonus == 0.0
            and spec_bonus == 0.0
        ):
            final_score = vec_score * 0.25
        else:
            final_score = (
                (vec_score * 0.40)
                + (bm25_score * 0.35)
                + (coverage * 0.25)
                + code_bonus
                + compound_bonus
                + phrase_bonus
                + tier_bonus
                + brand_bonus
                + spec_bonus
            )

        enriched = dict(item)
        enriched["data_tier"] = doc_tier
        enriched["tier_label"] = TIER_LABELS.get(doc_tier, "Tài liệu")
        enriched["matched_brand"] = matched_brand_name
        enriched["rerank_score"] = round(final_score, 4)
        reranked.append(enriched)

    reranked.sort(key=lambda x: x["rerank_score"], reverse=True)
    return reranked[:top_k]
