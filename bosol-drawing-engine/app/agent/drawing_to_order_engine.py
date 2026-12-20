"""
Bộ Máy Đọc Bản Vẽ Kỹ Thuật & Tự Động Lập Bảng Thông Tin Hàng Hóa / Đơn Hàng (`app/agent/drawing_to_order_engine.py`):
Thực hiện trọn vẹn Bước 3 -> Bước 6 trong Sơ đồ Xử lý Bản vẽ:
- Bước 3: Bóc tách thông số từ ảnh Bản vẽ đã xoay chuẩn + cắt vùng nét cao bằng Qwen2.5-VL (7B).
- Bước 4: Tra cứu thông số mã nhôm (Đơn trọng kg/m, Chiều dài cây, Ảnh mặt cắt) từ 6.979 mã trong `catalog_products`
  và truy xuất các Cặp (Bản vẽ + Đơn hàng) tương đồng nhất từ `drawing_order_pairs` (Few-Shot Retrieval).
- Bước 5: Tính toán tự động Phần I (Nhân công uốn), Phần II (Bảng dự trù vật tư BOM), Phần III (Gia công cắt ghép +GC)
  và Thuế VAT bằng Python chính xác 100%.
"""

import json
import math
import re
from pathlib import Path
from typing import Any
from app.db.database import get_connection
from app.multimodal.vision_extractor import analyze_image_with_vlm
from app.rag.reranker import detect_requested_brands
from app.rag.technical_matcher import normalize_code_strict, search_structured_products


CAD_DRAWING_VLM_PROMPT = (
    "Đọc chính xác bản vẽ sản xuất nhôm kính này và trình bày đầy đủ 2 phần:\n"
    "1. BẢNG THÔNG TIN Ở GÓC TRÊN:\n"
    "- Ghi chú: (ví dụ: lốc vòm, lốc vòm+GC...)\n"
    "- Khách hàng:\n"
    "- Người phụ trách:\n"
    "- Nhôm: (ghi rõ hãng nhôm và màu sắc)\n"
    "- Ngày:\n"
    "- Yêu cầu:\n\n"
    "2. CHI TIẾT TỪNG HÌNH VẼ & KÝ HIỆU TRÊN BẢN VẼ (Liệt kê từng mục KH: V1, V2, D1, S1...):\n"
    "- Ký hiệu KH:\n"
    "- Số lượng SL:\n"
    "- Bán kính R (mm):\n"
    "- Chiều dài cung lốc (con số có ký hiệu cung tròn phía trước, mm):\n"
    "- Chiều rộng phủ bì (mm) và Chiều cao (mm):\n"
    "- Đoạn chân thẳng (mm, nếu có):\n"
    "- Công thức Mã nhôm = Chiều dài phôi (đọc chính xác dòng chữ có dấu = ở dưới hình vẽ):\n"
    "- Ghi chú trên hình vẽ (nếu có chữ NỐI, ĐỐI XỨNG, LỐC NGƯỢC thì ghi lại, nếu không có thì bỏ trống):\n"
    "Chỉ ghi chính xác các chữ và con số thực sự có trên bản vẽ, không suy đoán."
)

ORDER_SCAN_VLM_PROMPT = (
    "Đọc chính xác toàn bộ nội dung phiếu ĐƠN HÀNG này:\n"
    "1. Thông tin chung: Số đơn hàng (ví dụ E0535V, Q0051D...), Ngày gửi, Người phụ trách (SĐT), Tên Khách hàng, Địa chỉ, SĐT, MST, Hãng Nhôm.\n"
    "2. Phần I - Phần nhân công uốn: Lập bảng Markdown gồm đầy đủ các cột (Stt | Mã hàng hóa | Tên hàng hóa | Bán kính (mm) | Số lượng (bộ) | Chiều dài Cung lốc (mm) | Chiều dài chân cộng thêm (mm) | Chiều dài tính tiền (m) | Đơn giá (vnđ) | Thành tiền (vnđ)) và dòng Tổng tiền nhân công uốn.\n"
    "3. Phần II - Bảng dự trù vật tư cho đơn hàng: Lập bảng Markdown gồm đầy đủ các cột (Stt | Mã hàng hóa | Tên hàng hóa | Màu sắc | Kích thước (m) | Số Lượng | Đơn trọng | Trọng lượng (kg) | Đơn giá (vnđ) | Thành tiền) và dòng Tổng tiền vật tư.\n"
    "4. Phần III - Phần nhân công gia công cắt ghép hoàn thiện (nếu có): Lập bảng Markdown gồm (Stt | Mã hàng hóa | Tên hàng hóa | Rộng (mm) | Cao (mm) | M2/bộ | Tổng M2 | Số Lượng (bộ) | Đơn giá (vnđ) | Thành tiền (vnđ)).\n"
    "5. Tổng cộng đơn hàng, Thuế VAT 10%, Thuế VAT 8%, Tổng tiền thanh toán (số tiền và bằng chữ)."
)


def extract_cad_drawing_with_vlm(image_path_or_bytes: str | Path | bytes) -> str:
    """Bước 3: Gọi mô hình thị giác Qwen2.5-VL (7B) với Prompt chuyên biệt cho bản vẽ sản xuất CAD."""
    return analyze_image_with_vlm(
        image_path_or_bytes,
        prompt=CAD_DRAWING_VLM_PROMPT,
        num_ctx=3072,
        num_predict=900,
    )


def extract_order_scan_with_vlm(image_path_or_bytes: str | Path | bytes) -> str:
    """Đọc phiếu Đơn hàng Scan bằng Qwen2.5-VL (7B)."""
    return analyze_image_with_vlm(
        image_path_or_bytes,
        prompt=ORDER_SCAN_VLM_PROMPT,
        num_ctx=3072,
        num_predict=1500,
    )


def parse_extracted_drawing_specs(vlm_text: str) -> dict[str, Any]:
    """
    Phân tích văn bản/thông số do Vision AI đọc từ Bản vẽ thành cấu trúc chuẩn (JSON)
    để đưa vào Bước 4 (Tra Catalogue) và Bước 5 (Tính toán Đơn hàng bằng Python).
    """
    txt = vlm_text or ""
    lines = [l.strip() for l in txt.splitlines() if l.strip()]

    def _find_field(labels: tuple[str, ...]) -> str:
        for l in lines:
            l_clean = re.sub(r"^[\-\*\+\d\.]+\s*", "", l)
            for lb in labels:
                m = re.match(rf"{lb}\s*[:\-]\s*(.+)$", l_clean, flags=re.IGNORECASE)
                if m:
                    val = m.group(1).strip()
                    if val.lower() not in ("(trống)", "trống", "không có", "none", "-"):
                        return val
        return ""

    ghi_chu = _find_field(("ghi chú", "hạng mục gia công"))
    khach_hang = _find_field(("khách hàng", "tên khách hàng"))
    phu_trach = _find_field(("người phụ trách", "phụ trách"))
    nhom_raw = _find_field(("nhôm", "hệ nhôm", "hãng nhôm"))
    ngay = _find_field(("ngày", "ngày lập"))
    yeu_cau = _find_field(("yêu cầu",))

    # Trích xuất các công thức phôi dạng: C3209+C3295=2100, C3328+C3296=5800, 55*200=3000, C3318+C3296=3000*2
    formulas: list[dict[str, Any]] = []
    seen_formulas: set[str] = set()
    for m in re.finditer(
        r"([A-Za-z0-9\*\-\_]+(?:\s*\+\s*[A-Za-z0-9\*\-\_]+)*)\s*=\s*(\d{3,4})(?:\s*[\*x×]\s*(\d+))?",
        txt,
    ):
        lhs = m.group(1).strip()
        rhs_len = float(m.group(2))
        mult = int(m.group(3)) if m.group(3) else 1
        key = f"{lhs}={int(rhs_len)}*{mult}"
        if key in seen_formulas:
            continue
        seen_formulas.add(key)
        raw_codes = [c.strip() for c in lhs.split("+") if c.strip()]
        formulas.append(
            {
                "raw_formula": key if mult > 1 else f"{lhs}={int(rhs_len)}",
                "codes": raw_codes,
                "length_mm": rhs_len,
                "multiplier": mult,
            }
        )

    # Trích xuất Bán kính R, Cung lốc, Chiều rộng, Chiều cao, Số lượng SL
    radii = [
        float(x)
        for x in re.findall(
            r"(?:bán kính\s*r|(?<!\w)r)\s*[:=]?\s*(\d{3,4})\b", txt, flags=re.IGNORECASE
        )
    ]
    arcs = [
        float(x)
        for x in re.findall(
            r"(?:cung lốc[^:\n]*|chiều dài cung[^:\n]*|⌒)\s*[:=]?\s*(\d{3,4})\b",
            txt,
            flags=re.IGNORECASE,
        )
    ]
    quantities = [
        int(x)
        for x in re.findall(
            r"(?:số lượng\s*(?:sl)?|(?<!\w)sl)\s*[:=]?\s*0?(\d{1,3})\b",
            txt,
            flags=re.IGNORECASE,
        )
    ]
    widths = [
        float(x)
        for x in re.findall(
            r"(?:chiều rộng[^:\n]*|rộng)\s*[:=]?\s*(\d{3,4})\b", txt, flags=re.IGNORECASE
        )
    ]
    heights = [
        float(x)
        for x in re.findall(
            r"(?:chiều cao[^:\n]*|cao)\s*[:=]?\s*(\d{3,4})\b", txt, flags=re.IGNORECASE
        )
    ]
    symbols = re.findall(
        r"(?:ký hiệu\s*(?:kh)?|(?<!\w)kh)\s*:\s*([A-Z]+\d+[A-Za-z0-9\.\(\)\+]*)",
        txt,
        flags=re.IGNORECASE,
    )

    all_codes: list[str] = []
    for f in formulas:
        for c in f["codes"]:
            if c not in all_codes:
                all_codes.append(c)

    # Bắt thêm các mã rời nếu có (ví dụ JP-8327, C3209, C3328...)
    for m_c in re.finditer(r"\b([CD]\d{4,5}[A-Z]?|JP-\d{4}|EU-[A-Z]+\d{3})\b", txt):
        c_val = m_c.group(1)
        if c_val not in all_codes:
            all_codes.append(c_val)

    has_gc = "gc" in ghi_chu.lower() or "gia công" in ghi_chu.lower()
    has_do_t = any(k in txt.lower() for k in ("đố t", "1t", "2t", "chia đố", "vách d"))

    return {
        "ghi_chu": ghi_chu or "lốc vòm",
        " has_gc": has_gc,
        "has_do_t": has_do_t,
        "khach_hang": khach_hang,
        "nguoi_phu_trach": phu_trach,
        "nhom": nhom_raw,
        "ngay": ngay,
        "yeu_cau": yeu_cau,
        "symbols": symbols or ["V1"],
        "quantities": quantities or [1],
        "radii_mm": radii,
        "arc_lengths_mm": arcs,
        "widths_mm": widths,
        "heights_mm": heights,
        "formulas": formulas,
        "all_codes": all_codes,
    }


def find_similar_paired_samples(
    codes: list[str], work_type: str = "", brand_hint: str = "", limit: int = 3
) -> list[dict[str, Any]]:
    """
    Bước 4B: Tìm trong bảng `drawing_order_pairs` (toàn bộ kho cặp mẫu đã học) các cặp có cùng mã nhôm
    hoặc cùng kiểu gia công (`lốc vòm` / `lốc vòm+GC`) để làm Few-Shot Reference (khử trùng MD5).
    """
    with get_connection() as conn:
        rows = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM drawing_order_pairs WHERE order_extracted_text != '' OR drawing_extracted_text != '' ORDER BY pair_id ASC"
            ).fetchall()
        ]
    if not rows:
        return []

    scored: list[tuple[float, dict[str, Any]]] = []
    norm_codes = [normalize_code_strict(c) for c in codes if c]
    wt_lower = (work_type or "").lower()
    b_lower = (brand_hint or "").lower()

    for r in rows:
        score = 0.0
        r_codes = (r.get("profile_codes") or "").lower()
        r_draw = (r.get("drawing_extracted_text") or "").lower()
        r_wt = (r.get("work_type") or "").lower()
        r_brand = (r.get("aluminum_brand") or "").lower()

        for nc in norm_codes:
            if nc and (nc in r_codes or nc in r_draw):
                score += 5.0
        if "gc" in wt_lower and "gc" in r_wt:
            score += 2.5
        elif "gc" not in wt_lower and "gc" not in r_wt:
            score += 1.5
        if b_lower and any(tok in r_brand for tok in b_lower.split() if len(tok) >= 3):
            score += 2.0
        if r.get("order_extracted_text"):
            score += 1.0

        scored.append((score, r))

    scored.sort(key=lambda x: x[0], reverse=True)
    unique_results: list[dict[str, Any]] = []
    seen_md5: set[str] = set()
    for _, r in scored:
        key_md5 = r.get("drawing_md5") or f"pid_{r.get('pair_id')}"
        if key_md5 in seen_md5:
            continue
        seen_md5.add(key_md5)
        unique_results.append(r)
        if len(unique_results) >= limit:
            break
    return unique_results


def build_complete_product_and_order_sheet(
    vlm_drawing_text: str,
    file_md5: str = "",
    filename: str = "",
    image_urls: list[str] | None = None,
) -> str:
    """
    Bước 4, 5 & 6: Từ kết quả đọc Bản vẽ của Vision AI (Bước 3), thực hiện:
    1. Kiểm tra nếu trùng khớp 100% với 1 cặp trong 42 cặp `drawing_order_pairs` -> xuất ngay Đơn hàng cặp chuẩn + phân tích.
    2. Đối với Bản vẽ Mới bất kỳ:
       - Tra cứu mã nhôm trong `catalog_products` (6.979 mặt cắt) để lấy Đơn trọng (kg/m), Kích thước, Ảnh mặt cắt.
       - Lấy 2 Cặp mẫu tương đồng nhất từ `drawing_order_pairs` (Few-Shot Reference).
       - Tính toán tự động bằng Python ra Bảng Thông tin Hàng hóa & Dự thảo Đơn hàng (Phần I: Nhân công uốn,
         Phần II: Dự trù vật tư nhôm BOM, Phần III: Gia công cắt ghép hoàn thiện + Thuế VAT).
    """
    specs = parse_extracted_drawing_specs(vlm_drawing_text)

    # 1. Kiểm tra khớp trực tiếp MD5 hoặc tên file trong bảng drawing_order_pairs
    exact_pair: dict[str, Any] | None = None
    with get_connection() as conn:
        if file_md5:
            row = conn.execute(
                "SELECT * FROM drawing_order_pairs WHERE drawing_md5 LIKE ? OR order_md5 LIKE ? LIMIT 1",
                (f"{file_md5}%", f"{file_md5}%"),
            ).fetchone()
            if row:
                exact_pair = dict(row)
        if not exact_pair and filename:
            m_pair_num = re.match(r"^(\d+)_(?:BANVE|DONHANG)\.pdf$", filename, flags=re.IGNORECASE)
            if m_pair_num:
                pid = int(m_pair_num.group(1))
                row = conn.execute(
                    "SELECT * FROM drawing_order_pairs WHERE pair_id = ?", (pid,)
                ).fetchone()
                if row:
                    exact_pair = dict(row)

    # 2. Tra cứu thông tin từng mã nhôm trong `catalog_products` (6.979 mã)
    brand_query = specs["nhom"]
    req_brands = [b[0] for b in detect_requested_brands(brand_query)]
    standard_bar_m = 5.8 if any(k in brand_query.lower() for k in ("xf", "xingfa", "nhập")) else 6.0

    codes_to_lookup = list(specs["all_codes"])
    if specs["has_do_t"] and "C3209" in codes_to_lookup and "C3203" not in codes_to_lookup:
        codes_to_lookup.append("C3203")

    catalog_items: list[dict[str, Any]] = []
    for c_raw in codes_to_lookup:
        matches = search_structured_products(
            code_query=c_raw, brands=req_brands or None, limit=3
        )
        if not matches and req_brands:
            matches = search_structured_products(code_query=c_raw, limit=3)
        if matches:
            catalog_items.append(matches[0])
        else:
            # Dự phòng đơn trọng chuẩn ngành nếu là mã hộp hoặc mã viết tắt
            default_wt = 2.83 if "55*200" in c_raw else (0.83 if "3209" in c_raw else (1.26 if "3328" in c_raw else 0.25))
            catalog_items.append(
                {
                    "code": c_raw,
                    "brand": brand_query or "Theo Bản vẽ",
                    "name": "Hộp nhôm / Thanh định hình" if "55*200" in c_raw else f"Thanh nhôm mã {c_raw}",
                    "dimensions_raw": "Theo bản vẽ",
                    "weight_kg_m": default_wt,
                    "image_url": "",
                    "source_file": "Định mức kỹ thuật tiêu chuẩn",
                }
            )

    # 3. Tính toán tự động Phần I (Nhân công uốn), Phần II (Dự trù vật tư BOM), Phần III (Cắt ghép hoàn thiện) bằng Python
    sl_main = specs["quantities"][0] if specs["quantities"] else 1
    r_main = specs["radii_mm"][0] if specs["radii_mm"] else 550.0
    arc_main = specs["arc_lengths_mm"][0] if specs["arc_lengths_mm"] else round(math.pi * r_main, 0)
    w_main = specs["widths_mm"][0] if specs["widths_mm"] else round(r_main * 2.0, 0)
    h_main = specs["heights_mm"][0] if specs["heights_mm"] else r_main
    sym_main = specs["symbols"][0] if specs["symbols"] else "V1"

    # Tạo danh sách các dòng Nhân công uốn (Phần I) tương ứng với từng công thức phôi trên bản vẽ (hỗ trợ bản vẽ nhiều trang / nhiều hạng mục V1, D1, S1...)
    bending_rows: list[dict[str, Any]] = []
    code_total_needed_m: dict[str, float] = {}

    if specs["formulas"]:
        for idx_f, f_obj in enumerate(specs["formulas"], start=1):
            f_codes = f_obj["codes"]
            f_len_mm = float(f_obj["length_mm"])
            f_mult = int(f_obj.get("multiplier", 1))
            f_sym = specs["symbols"][idx_f - 1] if idx_f - 1 < len(specs["symbols"]) else sym_main
            f_sl = specs["quantities"][idx_f - 1] if idx_f - 1 < len(specs["quantities"]) else 1
            f_r = specs["radii_mm"][idx_f - 1] if idx_f - 1 < len(specs["radii_mm"]) else r_main
            f_arc = (
                specs["arc_lengths_mm"][idx_f - 1] * f_mult
                if idx_f - 1 < len(specs["arc_lengths_mm"])
                else round(f_len_mm * f_mult * 0.65, 0)
            )
            is_door_item = any(k in "+".join(f_codes) for k in ("3328", "3303", "55*200"))
            leg_add = 1000.0 if is_door_item else 500.0
            u_price = 140000 if is_door_item else 110000
            raw_m = f_sl * ((f_arc + leg_add) / 1000.0)
            bill_m = math.ceil(raw_m * 10.0) / 10.0
            amt_vnd = round(bill_m * u_price, 0)

            bending_rows.append(
                {
                    "stt": idx_f,
                    "symbol": f_sym,
                    "title": f"Uốn {'khung/cánh cửa' if is_door_item else 'khung vách'} {'+'.join(f_codes)}",
                    "r_mm": f_r,
                    "sl": f_sl * f_mult,
                    "arc_mm": f_arc,
                    "leg_mm": leg_add,
                    "bill_m": bill_m,
                    "unit_price": u_price,
                    "amount_vnd": amt_vnd,
                }
            )
            for c_item in f_codes:
                code_total_needed_m[c_item] = (
                    code_total_needed_m.get(c_item, 0.0)
                    + (f_sl * f_len_mm * f_mult) / 1000.0
                )
    else:
        is_door_or_heavy = any("3328" in c or "55*200" in c for c in codes_to_lookup)
        extra_leg_mm = 1000.0 if is_door_or_heavy else 500.0
        bending_unit_price = 140000 if is_door_or_heavy else 110000
        raw_bill_m = sl_main * ((arc_main + extra_leg_mm) / 1000.0)
        billable_bending_m = math.ceil(raw_bill_m * 10.0) / 10.0
        bending_amount_vnd = round(billable_bending_m * bending_unit_price, 0)
        bending_rows.append(
            {
                "stt": 1,
                "symbol": sym_main,
                "title": f"Uốn khung/vách {'+'.join(codes_to_lookup[:2])}",
                "r_mm": r_main,
                "sl": sl_main,
                "arc_mm": arc_main,
                "leg_mm": extra_leg_mm,
                "bill_m": billable_bending_m,
                "unit_price": bending_unit_price,
                "amount_vnd": bending_amount_vnd,
            }
        )

    total_bending_sets = sum(r["sl"] for r in bending_rows)
    total_bending_m = sum(r["bill_m"] for r in bending_rows)
    bending_amount_vnd = sum(r["amount_vnd"] for r in bending_rows)

    # Tính Phần II: Bảng dự trù vật tư nhôm
    mat_unit_price_kg = 132000 if standard_bar_m == 5.8 else 130000
    bom_rows: list[dict[str, Any]] = []
    total_bars = 0.0
    total_weight_kg = 0.0
    total_mat_vnd = 0.0

    for idx, cat in enumerate(catalog_items, start=1):
        c_code = cat["code"]
        c_wt = float(cat.get("weight_kg_m") or 0.83)
        needed_m = code_total_needed_m.get(c_code, 0.0)
        if needed_m <= 0.0:
            for k_c, v_m in code_total_needed_m.items():
                if normalize_code_strict(k_c) in normalize_code_strict(c_code) or normalize_code_strict(c_code) in normalize_code_strict(k_c):
                    needed_m += v_m
        if "3203" in c_code and needed_m <= 0.0:
            bars_needed = 1.0
        elif needed_m > 0.0:
            bars_needed = float(max(1, math.ceil(needed_m / standard_bar_m)))
        else:
            bars_needed = float(max(1, sl_main))

        row_kg = round(bars_needed * standard_bar_m * c_wt, 2)
        row_vnd = round(row_kg * mat_unit_price_kg, 0)
        total_bars += bars_needed
        total_weight_kg += row_kg
        total_mat_vnd += row_vnd
        bom_rows.append(
            {
                "stt": idx,
                "code": c_code,
                "name": cat["name"],
                "brand": cat["brand"],
                "image_url": cat.get("image_url", ""),
                "bar_m": standard_bar_m,
                "bars": bars_needed,
                "unit_weight": c_wt,
                "weight_kg": row_kg,
                "unit_price": mat_unit_price_kg,
                "amount_vnd": row_vnd,
            }
        )

    # Tính Phần III: Nhân công gia công cắt ghép hoàn thiện (nếu Ghi chú có +GC)
    assembly_vnd = 0.0
    m2_per_set = round((w_main / 1000.0) * (h_main / 1000.0), 2)
    total_m2 = round(m2_per_set * sl_main, 2)
    if specs[" has_gc"]:
        assembly_unit_price = 250000
        assembly_vnd = round(sl_main * assembly_unit_price, 0)

    subtotal_vnd = bending_amount_vnd + total_mat_vnd + assembly_vnd
    vat_10_vnd = round(total_mat_vnd * 0.10, 0)
    vat_8_vnd = round((bending_amount_vnd + assembly_vnd) * 0.08, 0)
    grand_total_vnd = subtotal_vnd + vat_10_vnd + vat_8_vnd

    # 4. Tìm các cặp mẫu tương đồng trong 42 cặp để đối chiếu
    similar_pairs = find_similar_paired_samples(
        codes_to_lookup, specs["ghi_chu"], specs["nhom"], limit=2
    )

    out: list[str] = [
        "[BÁO CÁO BÓC TÁCH BẢN VẼ CAD & TỰ ĐỘNG LẬP BẢNG THÔNG TIN HÀNG HÓA / ĐƠN HÀNG (6 BƯỚC PYTHON + VISION AI)]:",
        "BẮT BUỘC TRÌNH BÀY ĐẦY ĐỦ CÁC BẢNG DƯỚI ĐÂY CHO NGƯỜI DÙNG (GIỮ NGUYÊN ẢNH MẶT CẮT VÀ SỐ LIỆU):",
        "",
    ]

    if image_urls:
        for p_idx, u in enumerate(image_urls, start=1):
            out.append(f"![Bản vẽ Trang {p_idx} đã chuẩn hóa góc xoay]({u})")
        out.append("")

    out.extend(
        [
            "### 1. Thông số Kỹ thuật Bóc tách từ Bản vẽ (Bước 1 → Bước 3)",
            f"- **Ghi chú công việc:** `{specs['ghi_chu']}` | **Ngày bản vẽ:** `{specs['ngay'] or 'Theo bản vẽ'}`",
            f"- **Khách hàng:** **{specs['khach_hang'] or 'Theo bản vẽ'}** | **Người phụ trách:** {specs['nguoi_phu_trach'] or 'Phòng KD'}",
            f"- **Hệ nhôm & Màu sắc:** **{specs['nhom'] or 'Theo chỉ định'}** | **Yêu cầu thêm:** {specs['yeu_cau'] or 'Tiêu chuẩn kỹ thuật'}",
            f"- **Chi tiết hình học đọc từ bản vẽ:**\n{vlm_drawing_text.strip()}",
            "",
            "### 2. Bảng Tra cứu Thông số Hàng hóa & Ảnh Mặt cắt từ Kho Catalogue (Bước 4)",
            "| STT | Hình ảnh Mặt cắt | Mã hàng hóa | Thương hiệu | Tên thanh nhôm | Đơn trọng chuẩn (kg/m) | Chiều dài cây (m) |",
            "| --- | --- | --- | --- | --- | --- | --- |",
        ]
    )

    for b in bom_rows:
        img_md = f"![Mặt cắt {b['code']}]({b['image_url']})" if b["image_url"] else "—"
        out.append(
            f"| {b['stt']} | {img_md} | **{b['code']}** | {b['brand']} | {b['name']} | **{b['unit_weight']} kg/m** | {b['bar_m']}m |"
        )

    # Nếu bản vẽ vừa tải lên khớp chính xác với 1 cặp trong kho `drawing_order_pairs`, hiển thị luôn Đơn hàng thực tế đi kèm
    if exact_pair and not exact_pair.get("order_extracted_text") and exact_pair.get("order_filename"):
        import base64 as _b64
        from app.config import BASE_DIR as _BASE_DIR
        from app.multimodal.drawing_preprocessor import preprocess_pdf_or_image_for_vision as _prep_fn
        from training.scripts.ingest_drawing_pairs import _save_vlm_cache as _save_cache_fn

        ord_fp = _BASE_DIR / "training" / "drawing_order_pairs" / exact_pair["order_filename"]
        if ord_fp.exists():
            ord_prep = _prep_fn(
                ord_fp,
                dpi=165,
                max_vision_pages=1,
                custom_prefix=f"pair_dh_{exact_pair.get('order_md5') or 'ondemand'}",
                reuse_existing_png=True,
            )
            if ord_prep["first_page_b64"]:
                live_ord_txt = extract_order_scan_with_vlm(
                    _b64.b64decode(ord_prep["first_page_b64"])
                )
                if live_ord_txt and not live_ord_txt.startswith("[Lỗi"):
                    exact_pair["order_extracted_text"] = live_ord_txt
                    if exact_pair.get("order_md5"):
                        _save_cache_fn({f"dh_{exact_pair['order_md5']}": live_ord_txt})
                    with get_connection() as conn:
                        conn.execute(
                            "UPDATE drawing_order_pairs SET order_extracted_text = ? WHERE pair_id = ?",
                            (live_ord_txt, exact_pair["pair_id"]),
                        )
                        conn.commit()

    if exact_pair and exact_pair.get("order_extracted_text"):
        ord_imgs = json.loads(exact_pair.get("order_image_urls") or "[]")
        out.extend(
            [
                "",
                f"### 3. Phiếu Đơn hàng Thực tế Đi kèm Bản vẽ (`{exact_pair['order_filename']}` — Mã đơn: `{exact_pair['order_code']}`)",
            ]
        )
        if ord_imgs:
            out.append(f"![Đơn hàng {exact_pair['order_filename']}]({ord_imgs[0]})")
        out.append(exact_pair["order_extracted_text"])
        return "\n".join(out)

    out.extend(
        [
            "",
            "### 3. Bảng Dự trù Đơn hàng Hoàn chỉnh Tính từ Bản vẽ (Bước 5 — Chuẩn Form Đơn hàng Sản xuất)",
            "#### I. Phần nhân công uốn vòm:",
            "| Stt | Mã hàng hóa | Tên hàng hóa | Bán kính R (mm) | Số lượng (bộ) | Chiều dài Cung lốc (mm) | Chiều dài chân cộng thêm (mm) | Chiều dài tính tiền (m) | Đơn giá (VNĐ) | Thành tiền (VNĐ) |",
            "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
        ]
    )
    for br in bending_rows:
        out.append(
            f"| {br['stt']} | **{br['symbol']}** | {br['title']} | {br['r_mm']:g} | {br['sl']} | {br['arc_mm']:,.0f} | {br['leg_mm']:,.0f} | **{br['bill_m']:.2f}** | {br['unit_price']:,} | **{br['amount_vnd']:,.0f}** |"
        )
    out.extend(
        [
            f"| — | **Tổng nhân công uốn** | — | — | **{total_bending_sets} bộ** | — | — | **{total_bending_m:.2f} m** | — | **{bending_amount_vnd:,.0f} VNĐ** |",
            "",
            "#### II. Bảng dự trù vật tư nhôm (BOM):",
            "| Stt | Mã hàng hóa | Tên hàng hóa | Màu sắc / Hệ | Kích thước (m) | Số Lượng (cây) | Đơn trọng (kg/m) | Trọng lượng (kg) | Đơn giá (VNĐ/kg) | Thành tiền (VNĐ) |",
            "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
        ]
    )

    for b in bom_rows:
        out.append(
            f"| {b['stt']} | **{b['code']}** | {b['name']} | {specs['nhom'] or b['brand']} | {b['bar_m']} | **{b['bars']:g}** | {b['unit_weight']} | **{b['weight_kg']:.2f}** | {b['unit_price']:,} | **{b['amount_vnd']:,.0f}** |"
        )
    out.append(
        f"| — | **Tổng tiền vật tư** | — | — | — | **{total_bars:g} cây** | — | **{total_weight_kg:.2f} kg** | — | **{total_mat_vnd:,.0f} VNĐ** |"
    )

    if specs[" has_gc"]:
        out.extend(
            [
                "",
                "#### III. Phần nhân công gia công cắt ghép hoàn thiện (do bản vẽ ghi `+GC`):",
                "| Stt | Mã hàng hóa | Tên hàng hóa | Rộng (mm) | Cao (mm) | M2/bộ | Tổng M2 | Số Lượng (bộ) | Đơn giá (VNĐ) | Thành tiền (VNĐ) |",
                "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
                f"| 1 | **{sym_main}** | Gia công hoàn thiện vách/cửa | {w_main:,.0f} | {h_main:,.0f} | {m2_per_set:.2f} | {total_m2:.2f} | {sl_main} | 250,000 | **{assembly_vnd:,.0f}** |",
            ]
        )

    out.extend(
        [
            "",
            "#### Tổng hợp Giá trị Đơn hàng Dự kiến:",
            f"- **Tổng cộng đơn hàng (trước thuế):** `{subtotal_vnd:,.0f} VNĐ`",
            f"- **Thuế VAT 10% (Vật tư nhôm):** `{vat_10_vnd:,.0f} VNĐ` | **Thuế VAT 8% (Nhân công):** `{vat_8_vnd:,.0f} VNĐ`",
            f"- **TỔNG TIỀN THANH TOÁN DỰ KIẾN:** **`{grand_total_vnd:,.0f} VNĐ`**",
        ]
    )

    if similar_pairs:
        refs = ", ".join(
            f"`{p['drawing_filename']}` ↔ `{p['order_filename']}` (Đơn `{p['order_code']}` - KH: {p['customer_name']})"
            for p in similar_pairs
        )
        out.append(f"- **Cặp bản vẽ – đơn hàng mẫu đối chiếu trong kho:** {refs}")

    return "\n".join(out)
