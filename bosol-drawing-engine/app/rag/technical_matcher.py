"""
Module Đối chiếu Thông số Kỹ thuật & Hàng hóa Có Cấu trúc (Bosol Technical Matcher).
Thực hiện 4 nhiệm vụ cốt lõi:
1. Chuẩn hóa 5.052 dòng dữ liệu từ 25 bộ Catalogue thành bảng SQL `catalog_products`
   với đầy đủ trường kỹ thuật: Mã chuẩn hóa, Hãng, Hệ nhôm, Chủng loại thanh, Rộng, Cao, Dày (mm), Tỉ trọng (kg/m).
2. Tìm kiếm theo tổ hợp thông số kỹ thuật (Structured Multi-Attribute Search).
3. Tìm và so sánh Mặt cắt Tương đương giữa các hãng (Cross-Brand Equivalent Profile Finder).
4. Đánh giá Mức độ Bằng chứng Kỹ thuật (Confidence Gate: HIGH / MEDIUM / LOW) từ OCR + Vision AI
   để quyết định khi nào khẳng định mã hàng và khi nào cần hỏi lại người dùng.
"""

import hashlib
import json
import re
from typing import Any
from app.config import settings
from app.db.database import (
    get_connection,
    bulk_replace_catalog_products,
    count_catalog_products,
)
from app.rag.reranker import detect_requested_brands


def normalize_code_strict(code: str) -> str:
    """Chuẩn hóa mã hàng về chuỗi chữ-số liền nhau để tra cứu bất kể dấu cách hay gạch ngang."""
    return re.sub(r"[^a-z0-9]", "", (code or "").lower())


def infer_series_system(code: str, name: str, brand: str, source_file: str) -> str:
    """Tự động phân loại Hệ nhôm từ tên hàng, mã hàng và tên file Catalogue."""
    combined = f"{code} {name} {brand} {source_file}".lower()
    if any(k in combined for k in ("thủy lực", "thuy luc", "ctl65", "qvtl")):
        return "Hệ Thủy lực"
    if any(k in combined for k in ("trượt quay", "truot quay", "tq")):
        return "Hệ Trượt quay"
    if any(k in combined for k in ("xếp trượt", "xep truot", "yxf63", "xt")):
        return "Hệ Xếp trượt"
    if any(k in combined for k in ("mặt dựng", "mat dung", "hệ 52", "he 52", "yx50", "yx65")):
        return "Hệ Mặt dựng"
    if any(k in combined for k in ("chấn song", "chan song", "kb115")):
        return "Hệ Chấn song"
    if any(k in combined for k in ("lan can", "tlc70")):
        return "Hệ Lan can"
    if any(k in combined for k in ("lá sách", "la sach", "chớp")):
        return "Hệ Lá sách / Lam chớp"
    if any(k in combined for k in ("slim", "slim40")):
        return "Hệ Slim"
    if any(k in combined for k in ("nội thất", "tủ", "cánh kính")):
        return "Hệ Nội thất / Tủ"
    if any(k in combined for k in ("soco120", "soco180", "120-180")):
        return "Hệ SOCO 120-180"
    if any(k in combined for k in ("soco94", "hệ 94")):
        return "Hệ 94 (SOCO94)"
    if any(k in combined for k in ("soco80", "hệ 80")):
        return "Hệ 80 (SOCO80)"
    if any(k in combined for k in ("hệ 65", "he 65", "soco65", "65 ", "r65", "eu65")):
        return "Hệ 65"
    if any(k in combined for k in ("hệ 60", "he 60", "r60", "eu60")):
        return "Hệ 60"
    if any(k in combined for k in ("hệ 93", "he 93", "lùa 93", "cửa lùa 93", "yx93")):
        return "Hệ 93"
    if any(k in combined for k in ("hệ 55", "he 55", "xf55", "eu55", "r55", "lùa 55", "yx55", "c55", "vh55")):
        return "Hệ 55"
    if any(k in combined for k in ("hệ 100", "he 100", "soco100", "100")):
        return "Hệ 100"
    return "Hệ tiêu chuẩn"


def infer_profile_category(name: str, code: str = "") -> str:
    """Tự động phân nhóm chủng loại công năng của thanh nhôm từ Tên hàng hóa."""
    n = f"{name} {code}".lower()
    if "khung bao" in n or "khung cửa" in n or "khung vách" in n:
        if "cửa đi" in n:
            return "Khung bao cửa đi"
        if "cửa sổ" in n:
            return "Khung bao cửa sổ"
        if "lùa" in n or "trượt" in n:
            return "Khung bao cửa lùa"
        return "Khung bao"
    if "cánh" in n:
        if "cửa đi" in n or "thủy lực" in n:
            return "Cánh cửa đi"
        if "cửa sổ" in n:
            return "Cánh cửa sổ"
        if "lùa" in n or "trượt" in n:
            return "Cánh cửa lùa"
        return "Thanh cánh"
    if any(k in n for k in ("đố động", "đố t", "đố chia", "đố tĩnh", "đố ngang", "đố đứng", "đố")):
        return "Đố cửa / Đố chia"
    if any(k in n for k in ("nẹp kính", "sập kính", "sập", "nẹp")):
        return "Nẹp kính / Sập"
    if any(k in n for k in ("phào", "chỉ", "trang trí")):
        return "Phào / Chỉ trang trí"
    if any(k in n for k in ("ray", "dẫn hướng")):
        return "Ray / Dẫn hướng"
    if any(k in n for k in ("hộp", "lam", "chớp")):
        return "Thanh hộp / Lam"
    if any(k in n for k in ("ốp", "nắp", "đế", "ngưỡng", "bản lề", "ke", "chuyển hướng", "nối")):
        return "Thanh phụ / Ốp / Đế"
    return "Thanh định hình khác"


def parse_dimensions_mm(dims_raw: str, code: str = "") -> tuple[float, float, float]:
    """
    Tách chuỗi Kích thước (ví dụ: '65 x 70 x 2.0', '55*50*1.4', 'Rộng 80 x Cao 60')
    thành bộ 3 số thực (width_mm, height_mm, thickness_mm).
    """
    cleaned = (dims_raw or "").replace(",", ".")
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", cleaned)]
    width, height, thickness = 0.0, 0.0, 0.0

    if len(nums) >= 3:
        width, height, thickness = nums[0], nums[1], nums[2]
    elif len(nums) == 2:
        if nums[1] <= 5.0 and nums[0] > 10.0:
            width, thickness = nums[0], nums[1]
        else:
            width, height = nums[0], nums[1]
    elif len(nums) == 1:
        if nums[0] <= 5.0:
            thickness = nums[0]
        else:
            width = nums[0]

    # Nếu chưa có độ dày trong cột Kích thước, kiểm tra hậu tố mã hàng (ví dụ: EU - D3303-1.8)
    if thickness == 0.0 and code:
        code_clean = code.replace(",", ".")
        m_thick = re.search(r"[-_](\d\.\d{1,2})$", code_clean.strip())
        if m_thick:
            val = float(m_thick.group(1))
            if 0.5 <= val <= 5.0:
                thickness = val

    return round(width, 2), round(height, 2), round(thickness, 2)


def sync_structured_catalog_db(force: bool = False) -> int:
    """
    Đọc toàn bộ các dòng sản phẩm từ vector_index.json và nạp vào bảng SQL `catalog_products`.
    """
    existing_cnt = count_catalog_products()
    if existing_cnt > 1000 and not force:
        return existing_cnt

    vec_file = settings.CHROMA_DB_PATH / "vector_index.json"
    if not vec_file.exists():
        return 0

    chunks = json.loads(vec_file.read_text(encoding="utf-8"))
    seen_keys: set[str] = set()
    structured_rows: list[dict[str, Any]] = []

    for chunk in chunks:
        fname = chunk.get("filename", "")
        if not fname.lower().endswith(".xlsx"):
            continue
        page = int(chunk.get("page", 1))
        doc_id = chunk.get("doc_id", "")
        text = chunk.get("text", "")

        for line in text.split("\n"):
            line_s = line.strip()
            if not line_s.startswith("|") or "---" in line_s or "Mã hàng hóa" in line_s:
                continue
            cells = [c.strip() for c in line_s.strip("|").split("|")]
            if len(cells) < 8:
                continue

            img_cell = cells[1]
            img_match = re.search(r"\((/static/catalog_images/[^\s\)]+)\)", img_cell)
            img_url = img_match.group(1) if img_match else ""

            code = cells[2].strip()
            brand = cells[3].strip()
            name = cells[4].strip()
            color = cells[5].strip()
            dims_raw = cells[6].strip()
            weight_raw = cells[7].strip().replace(",", ".")

            if not code and not name:
                continue

            norm_c = normalize_code_strict(code)
            w_nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", weight_raw)]
            weight_val = round(w_nums[0], 4) if w_nums else 0.0

            dedup_key = f"{norm_c}|{brand.lower()}|{name.lower()}|{weight_val}"
            if dedup_key in seen_keys:
                continue
            seen_keys.add(dedup_key)

            width_mm, height_mm, thickness_mm = parse_dimensions_mm(dims_raw, code)
            series_sys = infer_series_system(code, name, brand, fname)
            prof_cat = infer_profile_category(name, code)
            rec_id = "prod-" + hashlib.md5(dedup_key.encode("utf-8")).hexdigest()[:12]

            structured_rows.append(
                {
                    "id": rec_id,
                    "code": code,
                    "norm_code": norm_c,
                    "brand": brand,
                    "series_system": series_sys,
                    "profile_category": prof_cat,
                    "name": name,
                    "color": color,
                    "dimensions_raw": dims_raw,
                    "width_mm": width_mm,
                    "height_mm": height_mm,
                    "thickness_mm": thickness_mm,
                    "weight_kg_m": weight_val,
                    "image_url": img_url,
                    "source_file": fname,
                    "source_page": page,
                    "doc_id": doc_id,
                }
            )

    if structured_rows:
        return bulk_replace_catalog_products(structured_rows)
    return 0


def search_structured_products(
    code_query: str = "",
    brands: list[str] | None = None,
    category: str = "",
    series: str = "",
    width_mm: float = 0.0,
    height_mm: float = 0.0,
    thickness_mm: float = 0.0,
    weight_range: tuple[float, float] | None = None,
    limit: int = 12,
) -> list[dict[str, Any]]:
    """Truy vấn hàng hóa trong bảng `catalog_products` theo tổ hợp thông số kỹ thuật."""
    sync_structured_catalog_db(force=False)

    clauses: list[str] = ["1=1"]
    params: list[Any] = []

    if code_query:
        nc = normalize_code_strict(code_query)
        if nc:
            clauses.append("(norm_code = ? OR norm_code LIKE ? OR LOWER(code) LIKE ?)")
            params.extend([nc, f"%{nc}%", f"%{code_query.lower().strip()}%"])

    if brands:
        b_ors = []
        for b in brands:
            b_ors.append("(LOWER(brand) LIKE ? OR LOWER(source_file) LIKE ?)")
            params.extend([f"%{b.lower()}%", f"%{b.lower()}%"])
        clauses.append("(" + " OR ".join(b_ors) + ")")

    if category:
        clauses.append("(LOWER(profile_category) LIKE ? OR LOWER(name) LIKE ?)")
        params.extend([f"%{category.lower()}%", f"%{category.lower()}%"])

    if series:
        clauses.append("LOWER(series_system) LIKE ?")
        params.append(f"%{series.lower()}%")

    if thickness_mm > 0:
        clauses.append("ABS(thickness_mm - ?) <= 0.16")
        params.append(thickness_mm)

    if width_mm > 0:
        clauses.append("(ABS(width_mm - ?) <= 5.0 OR ABS(height_mm - ?) <= 5.0)")
        params.extend([width_mm, width_mm])

    if height_mm > 0:
        clauses.append("(ABS(height_mm - ?) <= 5.0 OR ABS(width_mm - ?) <= 5.0)")
        params.extend([height_mm, height_mm])

    if weight_range:
        clauses.append("weight_kg_m BETWEEN ? AND ?")
        params.extend([weight_range[0], weight_range[1]])

    where_sql = " AND ".join(clauses)
    sql = f"""
        SELECT * FROM catalog_products
        WHERE {where_sql}
        ORDER BY
            CASE WHEN norm_code = ? THEN 0 ELSE 1 END,
            weight_kg_m DESC
        LIMIT ?
    """
    params.extend([normalize_code_strict(code_query) if code_query else "", limit])

    with get_connection() as conn:
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]


def find_equivalent_profiles(user_query: str, top_k: int = 8) -> str:
    """
    Tìm các mặt cắt tương đương giữa các hãng khi người dùng hỏi:
    - 'Tìm mã tương đương với 65 701A của BLK bên hãng OWIN / Yangli'
    - 'So sánh mặt cắt tương đương mã R60-01'
    """
    q_lower = (user_query or "").lower()
    equiv_triggers = (
        "tương đương",
        "thay thế",
        "tương tự",
        "giống mã",
        "cùng biên dạng",
        "đổi sang hãng",
        "so sánh mặt cắt",
    )
    if not any(t in q_lower for t in equiv_triggers):
        return ""

    sync_structured_catalog_db(force=False)

    # 1. Tìm mã gốc trong câu hỏi
    candidate_tokens = [
        t for t in re.findall(r"[a-z0-9]+(?:\s*[-_.]\s*[a-z0-9.]+)*", q_lower)
        if any(ch.isdigit() for ch in t) and len(t) >= 3
    ]
    space_codes = re.findall(r"\b\d{2,3}\s+[0-9]{3,4}[a-z0-9]*\b", q_lower)
    all_codes = space_codes + candidate_tokens

    source_prod: dict[str, Any] | None = None
    for c_tok in all_codes:
        hits = search_structured_products(code_query=c_tok, limit=3)
        if hits:
            source_prod = hits[0]
            break

    if not source_prod:
        return ""

    src_cat = source_prod["profile_category"]
    src_series = source_prod["series_system"]
    src_weight = float(source_prod["weight_kg_m"] or 0.0)
    src_brand = source_prod["brand"]
    src_code = source_prod["code"]

    requested_brands = [b_name for b_name, _ in detect_requested_brands(q_lower)]
    target_brands = [
        b for b in requested_brands if b.lower() not in src_brand.lower()
    ]

    # Tìm các sản phẩm cùng chủng loại & hệ nhôm ở các hãng khác
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM catalog_products
            WHERE profile_category = ?
              AND LOWER(brand) != LOWER(?)
              AND weight_kg_m > 0
            """,
            (src_cat, src_brand),
        ).fetchall()

    candidates: list[dict[str, Any]] = []
    for r in rows:
        d = dict(r)
        if target_brands:
            b_match = any(
                tb in d["brand"].lower() or tb in d["source_file"].lower()
                for tb in target_brands
            )
            if not b_match:
                continue

        # Tính điểm tương đồng kỹ thuật (cùng hệ nhôm + chênh lệch tỉ trọng & kích thước thấp)
        same_series_bonus = 20.0 if d["series_system"] == src_series else 0.0
        w_diff = abs(float(d["weight_kg_m"]) - src_weight) if src_weight > 0 else 0.5
        w_score = max(0.0, 50.0 - (w_diff * 45.0))
        d["equiv_score"] = round(same_series_bonus + w_score, 1)
        d["weight_diff"] = round(float(d["weight_kg_m"]) - src_weight, 3)
        candidates.append(d)

    candidates.sort(key=lambda x: x["equiv_score"], reverse=True)
    top_equivs = candidates[:top_k]
    if not top_equivs:
        return ""

    src_img = f"![Mặt cắt {src_code}]({source_prod['image_url']})" if source_prod.get("image_url") else ""
    lines = [
        "[BẢNG ĐỐI CHIẾU MẶT CẮT TƯƠNG ĐƯƠNG ĐA HÃNG TRONG KHO CATALOGUE]:",
        f"- **Mã gốc đối chiếu**: **{src_code}** ({src_brand}) | Chủng loại: {src_cat} | {src_series} | Kích thước: {source_prod['dimensions_raw']} | Tỉ trọng: **{src_weight} kg/m** {src_img}",
        "- **Các mã tương đương về công năng & thông số kỹ thuật ở các hãng khác:**",
        "| Hình ảnh mặt cắt | Mã tương đương | Thương hiệu | Hệ nhôm | Tên hàng hóa | Kích thước (mm) | Tỉ trọng (kg/m) | Chênh lệch tỉ trọng | Nguồn Catalogue |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for eq in top_equivs:
        img_md = f"![Mặt cắt {eq['code']}]({eq['image_url']})" if eq.get("image_url") else ""
        diff_str = f"{eq['weight_diff']:+.3f} kg/m"
        lines.append(
            f"| {img_md} | **{eq['code']}** | {eq['brand']} | {eq['series_system']} | "
            f"{eq['name']} | {eq['dimensions_raw']} | **{eq['weight_kg_m']}** | {diff_str} | "
            f"{eq['source_file']} (Trang {eq['source_page']}) |"
        )
    return "\n".join(lines)


def evaluate_image_technical_evidence(
    ocr_text: str,
    vlm_description: str,
    visual_candidates: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Kết hợp bằng chứng từ 3 nguồn:
    1. Văn bản & Mã số từ OCR (ocr_text)
    2. Mô tả kỹ thuật từ Vision AI qwen2.5vl:7b (vlm_description)
    3. Ứng viên hình thái mặt cắt (visual_candidates)
    Chấm điểm độ tin cậy (Confidence Gate: HIGH / MEDIUM / LOW) và sinh ngữ cảnh đối chiếu chuẩn.
    """
    sync_structured_catalog_db(force=False)
    combined_text = f"{ocr_text}\n{vlm_description}".strip()
    comb_lower = combined_text.lower()

    # 1. Tìm các mã hàng thực tế từ bảng `catalog_products` có xuất hiện trong văn bản OCR / VLM
    exact_code_matches: list[dict[str, Any]] = []
    if combined_text:
        tokens = set(
            re.findall(r"[a-z0-9]+(?:\s*[-_.]\s*[a-z0-9.]+)+|\b[a-z0-9]{4,12}\b", comb_lower)
        )
        space_codes = set(re.findall(r"\b\d{2,3}\s+[0-9]{3,4}[a-z0-9]*\b", comb_lower))
        all_cand_codes = {
            t for t in (tokens | space_codes)
            if any(ch.isdigit() for ch in t) and len(normalize_code_strict(t)) >= 3
        }
        seen_ids: set[str] = set()
        for code_tok in sorted(all_cand_codes, key=len, reverse=True):
            nc = normalize_code_strict(code_tok)
            if len(nc) < 3 or nc.isdigit() and len(nc) <= 4:
                continue
            with get_connection() as conn:
                rows = conn.execute(
                    "SELECT * FROM catalog_products WHERE norm_code = ? LIMIT 6",
                    (nc,),
                ).fetchall()
                for r in rows:
                    d = dict(r)
                    if d["id"] not in seen_ids:
                        seen_ids.add(d["id"])
                        exact_code_matches.append(d)

    # 2. Nhận diện Thương hiệu, Chủng loại thanh, Hệ nhôm và Kích thước từ OCR + VLM
    detected_brands = [b_name for b_name, _ in detect_requested_brands(comb_lower)]
    detected_category = infer_profile_category(comb_lower)
    if detected_category == "Thanh định hình khác":
        detected_category = ""
    detected_series = infer_series_system("", comb_lower, "", "")
    if detected_series == "Hệ tiêu chuẩn":
        detected_series = ""

    # Tìm ứng viên theo thông số kỹ thuật (Brand + Category + Series)
    spec_matches: list[dict[str, Any]] = []
    if detected_category or detected_brands or detected_series:
        spec_matches = search_structured_products(
            brands=detected_brands if detected_brands else None,
            category=detected_category,
            series=detected_series,
            limit=8,
        )

    # 3. Xác định Mức độ Bằng chứng (Confidence Gate)
    top_vis_sim = float(visual_candidates[0]["similarity"]) if visual_candidates else 0.0

    # KỊCH BẢN 1: ĐỦ BẰNG CHỨNG (HIGH CONFIDENCE >= 85%)
    if exact_code_matches or top_vis_sim >= 96.0:
        confidence_tier = "HIGH"
        confidence_score = 95 if exact_code_matches else int(top_vis_sim)
        final_items = exact_code_matches if exact_code_matches else []
        missing_info: list[str] = []
    # KỊCH BẢN 2: BẰNG CHỨNG MỘT PHẦN (MEDIUM CONFIDENCE 45% - 84%)
    elif spec_matches or top_vis_sim >= 70.0 or len(combined_text) >= 30:
        confidence_tier = "MEDIUM"
        confidence_score = max(65, int(top_vis_sim))
        final_items = spec_matches[:6]
        missing_info = []
        if not detected_brands:
            missing_info.append("Thương hiệu / Hãng nhôm (ví dụ: BLK, Xingfa, OWIN, Yangli, Rolan...)")
        if not exact_code_matches:
            missing_info.append("Mã hiệu thanh nhôm hoặc Kích thước phủ bì Rộng x Cao x Độ dày (mm)")
    # KỊCH BẢN 3: THIẾU BẰNG CHỨNG (LOW CONFIDENCE < 45%)
    else:
        confidence_tier = "LOW"
        confidence_score = 30
        final_items = []
        missing_info = [
            "Tên hãng nhôm hoặc hệ nhôm (Hệ 55, Hệ 65, Thủy lực, Trượt quay...)",
            "Công năng của thanh nhôm (Khung bao, Cánh cửa, Đố T, Nẹp kính...)",
            "Kích thước Rộng x Cao x Độ dày (mm) hoặc ảnh chụp rõ tem/mặt cắt",
        ]

    # 4. Xây dựng Báo cáo Bằng chứng Kỹ thuật cho AI
    report_lines = [
        f"[BÁO CÁO PHÂN TÍCH KỸ THUẬT & ĐỐI CHIẾU DỮ LIỆU CATALOGUE — MỨC ĐỘ BẰNG CHỨNG: {confidence_tier} ({confidence_score}%)]"
    ]
    if ocr_text.strip():
        report_lines.append(f"- **Văn bản / Con số quét từ OCR**: {ocr_text.strip()[:600]}")
    if vlm_description.strip():
        report_lines.append(f"- **Phân tích cấu trúc từ Vision AI**: {vlm_description.strip()[:900]}")

    detected_summary = []
    if detected_brands:
        detected_summary.append(f"Hãng nhận diện: {', '.join(detected_brands).upper()}")
    if detected_series:
        detected_summary.append(f"Hệ nhôm: {detected_series}")
    if detected_category:
        detected_summary.append(f"Chủng loại: {detected_category}")
    if detected_summary:
        report_lines.append("- **Thông số kỹ thuật trích xuất được**: " + " | ".join(detected_summary))

    if final_items:
        report_lines.append(
            "\n**Bảng đối chiếu các mã hàng phù hợp trong kho 25 Catalogue:**\n"
            "| Hình ảnh mặt cắt | Mã hàng hóa | Thương hiệu | Hệ nhôm | Chủng loại | Tên hàng hóa | Kích thước (mm) | Tỉ trọng (kg/m) | Nguồn Catalogue |\n"
            "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"
        )
        for it in final_items[:6]:
            img_md = f"![Mặt cắt {it['code']}]({it['image_url']})" if it.get("image_url") else ""
            src_str = f"{it['source_file']} (Trang {it['source_page']})"
            report_lines.append(
                f"| {img_md} | **{it['code']}** | {it['brand']} | {it['series_system']} | "
                f"{it['profile_category']} | {it['name']} | {it['dimensions_raw']} | "
                f"**{it['weight_kg_m']}** | {src_str} |"
            )

    if visual_candidates and not exact_code_matches:
        report_lines.append(
            "\n**Các mặt cắt trong kho có biên dạng hình học tương đồng để tham khảo:**\n"
            "| Độ tương đồng hình học | Hình ảnh mặt cắt | Mã hàng hóa | Thương hiệu | Tên hàng hóa | Kích thước (mm) | Tỉ trọng (kg/m) | Nguồn Catalogue |\n"
            "| --- | --- | --- | --- | --- | --- | --- | --- |"
        )
        for vc in visual_candidates[:4]:
            img_md = f"![Mặt cắt {vc['code']}]({vc['img_url']})"
            src_str = f"{vc['filename']} (Trang {vc['page']})"
            report_lines.append(
                f"| {vc['similarity']}% | {img_md} | **{vc['code']}** | {vc['brand']} | "
                f"{vc['name']} | {vc['dimensions']} | **{vc['weight']}** | {src_str} |"
            )

    if confidence_tier == "HIGH":
        report_lines.append(
            "\n**CHỈ THỊ PHẢN HỒI (MỨC ĐỘ BẰNG CHỨNG CAO):**\n"
            "- Đã có đủ bằng chứng xác thực mã hàng hóa. Hãy trình bày rõ ràng thông số kỹ thuật, tỉ trọng, hãng sản xuất và BẮT BUỘC giữ nguyên cú pháp ảnh `![Mặt cắt ...](/static/catalog_images/...)` để hiển thị ảnh mặt cắt đối chiếu."
        )
    elif confidence_tier == "MEDIUM":
        missing_str = "; ".join(missing_info)
        report_lines.append(
            "\n**CHỈ THỊ PHẢN HỒI BẮT BUỘC (MỨC ĐỘ BẰNG CHỨNG MỘT PHẦN - KHÔNG KHẲNG ĐỊNH BỪA 1 MÃ DUY NHẤT):**\n"
            "1. Trình bày những thông tin kỹ thuật đã đọc được từ ảnh (chữ, số đo, loại mặt cắt).\n"
            "2. Liệt kê bảng các mã hàng ứng viên tương đương ở trên kèm đầy đủ hình ảnh mặt cắt `![Mặt cắt ...](/static/catalog_images/...)` để người dùng đối chiếu trực quan.\n"
            f"3. Giải thích rõ: Do nhiều hãng nhôm có mặt cắt gần giống nhau nên cần xác nhận thêm ({missing_str}), và đặt câu hỏi ngắn gọn để người dùng xác nhận thông tin còn thiếu trước khi chốt mã hàng cuối cùng."
        )
    else:
        missing_str = "; ".join(missing_info)
        report_lines.append(
            "\n**CHỈ THỊ PHẢN HỒI BẮT BUỘC (MỨC ĐỘ BẰNG CHỨNG THẤP):**\n"
            "1. Nêu trung thực những gì nhìn thấy được trên ảnh, tuyệt đối không tự đoán mã hàng.\n"
            f"2. Hỏi lại người dùng các thông tin kỹ thuật cần thiết ({missing_str}) để tra cứu chính xác trong 25 bộ Catalogue."
        )

    return {
        "confidence_tier": confidence_tier,
        "confidence_score": confidence_score,
        "exact_code_matches": exact_code_matches,
        "spec_matches": spec_matches,
        "detected_brands": detected_brands,
        "detected_category": detected_category,
        "detected_series": detected_series,
        "missing_info": missing_info,
        "formatted_report": "\n".join(report_lines),
    }

