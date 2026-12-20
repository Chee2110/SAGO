"""
Module 02, 03 & 04 — TECHNICAL, MATERIAL & OPERATION INTELLIGENCE:
- Module 04 (Nhóm 9, 10, 12, 15): Quản lý Kho, Nhà cung cấp, Tiến độ Sản xuất & Giao hàng
  kèm Cơ chế Biết Giới hạn Dữ liệu (Data Boundary Guardrail).
- Module 02 (Nhóm 13 & 20): Kiểm tra Chất lượng & Sai lệch Kỹ thuật (QC) + Tư vấn Kỹ thuật Nhôm kính.
- Module 03 (Nhóm 14): Quản lý Phụ kiện, Kính & Vật tư Đồng bộ theo Hệ nhôm và Đơn hàng.
"""

import json
import re
from typing import Any
from app.db.database import get_connection
from app.rag.reranker import detect_requested_brands
from app.rag.technical_matcher import normalize_code_strict, search_structured_products


def handle_operation_intelligence_query(query: str) -> str:
    """
    Module 04 (Nhóm 9, 10, 12, 15):
    Kiểm tra bảng dữ liệu vận hành (inventory_stock, supplier_imports, order_ledger).
    Áp dụng nghiêm ngặt Data Boundary Guardrail: Nếu dữ liệu tồn kho/nhập kho/lịch giao hàng thực tế
    chưa được nạp, thông báo minh bạch giới hạn dữ liệu (không bịa số tồn kho hay vị trí kệ),
    đồng thời cung cấp ngay nhu cầu vật tư thực tế của mã đó trong các Đơn hàng đang thực hiện (PDF_TEST)
    và thông số chuẩn từ Catalogue.
    """
    q_lower = (query or "").lower()

    with get_connection() as conn:
        inv_cnt = int(conn.execute("SELECT COUNT(*) FROM inventory_stock").fetchone()[0])
        sup_cnt = int(conn.execute("SELECT COUNT(*) FROM supplier_imports").fetchone()[0])
        orders = [dict(r) for r in conn.execute("SELECT * FROM order_ledger ORDER BY order_date DESC").fetchall()]

    # Tìm mã hàng được hỏi (nếu có)
    m_code = re.search(
        r"(?:mã\s+(?:nhôm\s+|hàng\s+)?|kho\s+của\s+mã\s+|nhập\s+mã\s+)([A-Za-z0-9\.\*]+(?:[\s\-_]+[A-Za-z0-9\.\*]+)?)",
        query,
        flags=re.IGNORECASE,
    )
    code_hint = ""
    if m_code:
        cand = m_code.group(1).strip()
        parts = cand.split()
        if len(parts) >= 2 and not any(ch.isdigit() for ch in parts[1]):
            cand = parts[0]
        if any(ch.isdigit() for ch in cand):
            code_hint = cand

    req_brands = [b[0] for b in detect_requested_brands(query)]

    lines: list[str] = [
        "[MODULE 04: OPERATION INTELLIGENCE — KHO HÀNG, NHÀ CUNG CẤP, SẢN XUẤT & GIAO VẬN (NHÓM 9, 10, 12, 15)]:",
        "BẮT BUỘC TUÂN THỦ NGHIÊM NGẶT GIỚI HẠN DỮ LIỆU (DATA BOUNDARY GUARDRAIL) DƯỚI ĐÂY:",
        "",
        "### 1. Trạng thái Kết nối Dữ liệu Vận hành (Data Boundary Guardrail)",
    ]

    if inv_cnt == 0 and sup_cnt == 0:
        lines.extend(
            [
                "- **Dữ liệu Tồn kho thực tế (`inventory_stock`) & Phiếu nhập/xuất kho (`supplier_imports`):** Hiện bằng **0 bản ghi** (chưa kết nối phần mềm ERP/Kho hoặc chưa tải lên file Excel Tồn kho / Vị trí kệ / Lịch xe giao hàng).",
                "- **Nguyên tắc bắt buộc khi trả lời:** Bosol **tuyệt đối không tự suy đoán hay bịa đặt** số cây tồn kho, vị trí giá kệ, thời gian giao hàng của nhà cung cấp hay trạng thái xe vận chuyển. Hãy thông báo rõ cho người dùng biết dữ liệu tồn kho/nhập xuất thực tế chưa được nạp, và trình bày **Nhu cầu vật tư thực tế từ các Đơn hàng đang thực hiện (`PDF_TEST`) + Thông số Catalogue** bên dưới.",
            ]
        )

    # 2. Tổng hợp nhu cầu vật tư & đơn giá thực tế từ 6 Đơn hàng trong PDF_TEST
    lines.extend(
        [
            "",
            "### 2. Tổng hợp Nhu cầu Vật tư, Đơn giá & Trạng thái các Đơn hàng Thực tế trong Hệ thống (`PDF_TEST`)",
            "| Mã đơn hàng | Ngày lập | Khách hàng | Hạng mục & Mã nhôm sử dụng | Số lượng thanh | Tổng khối lượng (kg) | Đơn giá trên đơn (VNĐ/kg) | Tổng Thanh toán (VNĐ) |",
            "| --- | --- | --- | --- | --- | --- | --- | --- |",
        ]
    )

    for o in orders:
        mats = json.loads(o.get("materials_json") or "[]")
        if mats:
            mat_codes = ", ".join(f"`{m['code']}` ({int(m['bars'])} cây)" for m in mats)
            u_prices = sorted({int(m["unit_price"]) for m in mats if m.get("unit_price")})
            price_str = " – ".join(f"{p:,}" for p in u_prices) if u_prices else "Khách cấp phôi"
        else:
            mat_codes = o["aluminum_brand_system"]
            price_str = "Trọn gói theo m2"

        lines.append(
            f"| **{o['order_code']}** | {o['order_date']} | {o['customer_name']} | {mat_codes} | "
            f"{o['material_bars']:g} thanh | {o['material_weight_kg']:.2f} kg | {price_str} | **{float(o['total_payment_vnd']):,.0f}** |"
        )

    # 3. Nếu người dùng hỏi cụ thể 1 mã hàng (ví dụ: C3209, 65 701A) hoặc 1 hãng (ví dụ: BLK), tra ngay thông số Catalogue + các đơn hàng đang dùng mã đó
    if code_hint or req_brands:
        cat_matches = search_structured_products(
            code_query=code_hint, brands=req_brands or None, limit=8
        )
        if not cat_matches and code_hint:
            cat_matches = search_structured_products(code_query=code_hint, limit=8)

        if cat_matches:
            lines.extend(
                [
                    "",
                    f"### 3. Thông số Kỹ thuật Chuẩn trong Catalogue của Mã/Hãng được hỏi (`{code_hint or ', '.join(req_brands)}`)",
                    "| Hình ảnh | Mã hàng hóa | Thương hiệu | Hệ nhôm | Tên thanh nhôm | Kích thước (mm) | Tỉ trọng (kg/m) | Nguồn Catalogue |",
                    "| --- | --- | --- | --- | --- | --- | --- | --- |",
                ]
            )
            for p in cat_matches:
                img_md = f"![{p['code']}]({p['image_url']})" if p.get("image_url") else "—"
                lines.append(
                    f"| {img_md} | **{p['code']}** | {p['brand']} | {p['series_system']} | {p['name']} | "
                    f"{p['dimensions_raw'] or '—'} | **{p['weight_kg_m']} kg/m** | `{p['source_file']}` |"
                )

    return "\n".join(lines)


def run_qc_and_technical_advisory(query: str) -> str:
    """
    Module 02 (Nhóm 13 & 20):
    - Nhóm 13: Kiểm tra Chất lượng & Sai lệch Kỹ thuật (QC) giữa kích thước thực tế và bản vẽ sản xuất,
      kiểm tra bán kính uốn vòm (R), chiều dài cung lốc và dung sai cho phép (±5mm, ±7mm).
    - Nhóm 20: Tư vấn Kỹ thuật & Xử lý Sự cố Ngành Nhôm Kính (tách biệt rõ thông số Catalogue và kỹ thuật thi công).
    """
    q_lower = (query or "").lower()
    lines: list[str] = [
        "[MODULE 02: TECHNICAL INTELLIGENCE — KIỂM TRA CHẤT LƯỢNG (QC), DUNG SAI GIA CÔNG & TƯ VẤN KỸ THUẬT (NHÓM 13 & 20)]:",
        "",
        "### 1. Tiêu chuẩn Dung sai Gia công & Kiểm soát Chất lượng (QC) Xác nhận từ Tài liệu Sản xuất (`E0008T.pdf`, `H0150.pdf`, `DH00001.pdf`)",
        "| Hạng mục Kiểm tra QC | Tiêu chuẩn Dung sai Cho phép | Quy định & Lưu ý Kỹ thuật bắt buộc tại Xưởng |",
        "| --- | --- | --- |",
        "| **Chiều dài cung lốc vòm tiêu chuẩn** | **`± 5.0 mm`** so với bản vẽ | Khách hàng nhận hàng, kiểm tra cung lốc trên dưỡng trước khi cắt ghép và lắp dựng. |",
        "| **Uốn vòm Hệ Mặt dựng / Hệ Thủy lực (có chân thẳng)** | **`± 7.0 mm`** tại vai vòm | Khi uốn vòm có đoạn chân thẳng (600mm–1000mm) sẽ có hiện tượng **hụt cung, vai vòm sai lệch ±7mm**. |",
        "| **Bán kính uốn nhỏ dưới tiêu chuẩn (`R < 400mm`)** | Dự trù hao hụt phôi uốn | Tỉ lệ nhăn bụng, gãy hoặc nứt bề mặt sơn/anode cao; bắt buộc cộng thêm chiều dài chân kẹp (`500mm – 1000mm`) và dự trù phôi uốn. |",
        "| **Gia công cửa thành phẩm (`BV cửa A.ĐIỆP NINH BÌNH`)** | Khoan lỗ thoát nước & bắt phụ kiện | Bắt buộc khoan lỗ thoát nước mưa trên khung bao dưới và rãnh thoát nước trước khi lắp kính. |",
    ]

    # Nếu câu hỏi có chứa 2 con số để so sánh sai lệch (ví dụ: R980 vs thực tế 988, hoặc 454mm vs R450)
    nums = [
        float(x.replace(",", "."))
        for x in re.findall(r"(?:[rR]\s*|\b)(\d{2,4}(?:[.,]\d+)?)\s*(?:mm\b|\b)", query)
        if float(x.replace(",", ".")) not in (55.0, 65.0, 93.0)
    ]
    if len(nums) >= 2:
        design_val, actual_val = nums[0], nums[1]
        diff_mm = round(actual_val - design_val, 2)
        abs_diff = abs(diff_mm)
        pct_diff = round((abs_diff / design_val) * 100.0, 2) if design_val > 0 else 0.0
        status_5mm = "ĐẠT (Trong ngưỡng ±5mm)" if abs_diff <= 5.0 else "VƯỢT NGƯỠNG ±5mm (Cần nghiệm thu lại)"
        status_7mm = "ĐẠT (Trong ngưỡng ±7mm hệ Thủy lực/Mặt dựng)" if abs_diff <= 7.0 else "KHÔNG ĐẠT (Vượt ngưỡng ±7mm)"
        lines.extend(
            [
                "",
                "### 2. Kết quả Tính toán Độ lệch Kỹ thuật (Python QC Calculator)",
                f"- **Kích thước / Bán kính thiết kế:** `{design_val:g} mm` | **Kích thước đo thực tế:** `{actual_val:g} mm`",
                f"- **Độ sai lệch tuyệt đối:** **`{diff_mm:+g} mm`** (Sai số tương đối: `{pct_diff}%`)",
                f"- **Đánh giá theo chuẩn cung lốc thường (`±5mm`):** **{status_5mm}**",
                f"- **Đánh giá theo chuẩn hệ Thủy lực / Mặt dựng có chân thẳng (`±7mm`):** **{status_7mm}**",
            ]
        )

    # Nếu hỏi so sánh hệ nhôm (ví dụ Hệ 55 vs Hệ 65, hoặc Hệ Slim vs Hệ thường), trích xuất số liệu thực tế từ catalog_products
    if any(k in q_lower for k in ("hệ 55", "hệ 65", "slim", "xệ cánh", "thấm nước", "cong vênh", "mở quay", "cửa lùa")):
        with get_connection() as conn:
            sys_rows = [
                dict(r)
                for r in conn.execute(
                    """
                    SELECT series_system,
                           COUNT(*) AS cnt,
                           ROUND(AVG(CASE WHEN width_mm > 0 THEN width_mm END), 1) AS avg_w,
                           ROUND(AVG(CASE WHEN thickness_mm > 0 THEN thickness_mm END), 2) AS avg_t,
                           ROUND(AVG(CASE WHEN weight_kg_m > 0 THEN weight_kg_m END), 3) AS avg_wt
                    FROM catalog_products
                    WHERE series_system IN ('Hệ 55', 'Hệ 65', 'Hệ 93', 'Hệ Slim', 'Hệ Thủy lực', 'Hệ Xếp trượt')
                    GROUP BY series_system
                    ORDER BY cnt DESC
                    """
                ).fetchall()
            ]
        if sys_rows:
            lines.extend(
                [
                    "",
                    "### 3. Bảng Đối chiếu Thông số Thực tế các Hệ Nhôm từ Kho 48 Catalogue (`6.979` mặt cắt)",
                    "| Hệ nhôm | Số lượng mã trong Kho | Bản rộng TB (mm) | Độ dày TB (mm) | Tỉ trọng TB (kg/m) | Ứng dụng Kỹ thuật Khuyến nghị |",
                    "| --- | --- | --- | --- | --- | --- |",
                ]
            )
            app_notes = {
                "Hệ 55": "Cửa đi mở quay, cửa sổ mở quay/hất, vách kính thông dụng (dày 1.2–2.0mm).",
                "Hệ 65": "Cửa đi/cửa sổ rãnh C Châu Âu hoặc vách mặt dựng chịu lực cao, cách âm/cách nhiệt tốt (dày 1.8–2.5mm).",
                "Hệ 93": "Cửa đi và cửa sổ mở trượt (lùa) 2 ray / 3 ray tiết kiệm không gian.",
                "Hệ Slim": "Cửa lùa không ray dưới / cửa mở quay khung cánh siêu mảnh (16–40mm), thẩm mỹ nội thất cao cấp.",
                "Hệ Thủy lực": "Cửa đi bản lề sàn khẩu độ lớn (bản cánh rộng 120–180mm, dày 2.0mm).",
                "Hệ Xếp trượt": "Cửa đi xếp gấp nhiều cánh (4–8 cánh) mở tối đa không gian mặt tiền.",
            }
            for sr in sys_rows:
                sname = sr["series_system"]
                lines.append(
                    f"| **{sname}** | {sr['cnt']} mã | {sr['avg_w'] or '—'} mm | {sr['avg_t'] or '—'} mm | "
                    f"**{sr['avg_wt'] or '—'} kg/m** | {app_notes.get(sname, 'Hệ tiêu chuẩn')} |"
                )

    return "\n".join(lines)


def lookup_synchronized_accessories_and_glass(query: str) -> str:
    """
    Module 03 (Nhóm 14): Quản lý Phụ kiện, Kính & Vật tư Đồng bộ.
    Tự động tra cứu các mã Nẹp kính / Sập, Đố cửa, Ốp/Phụ kiện cùng Hệ nhôm và Thương hiệu trong catalog_products,
    đồng thời xuất bảng định mức Phụ kiện - Gioăng - Kính đồng bộ theo đúng tiêu chuẩn dự án (`DA00015.pdf`, `E0008T.pdf`).
    """
    q_lower = (query or "").lower()
    req_brands = [b[0] for b in detect_requested_brands(query)]

    series_filter = ""
    if "65" in q_lower:
        series_filter = "Hệ 65"
    elif "93" in q_lower:
        series_filter = "Hệ 93"
    elif "slim" in q_lower:
        series_filter = "Hệ Slim"
    elif "thủy lực" in q_lower:
        series_filter = "Hệ Thủy lực"
    elif "55" in q_lower:
        series_filter = "Hệ 55"

    # Tìm các mã Nẹp kính / Sập & Thanh phụ đồng bộ trong catalog_products
    bead_matches = search_structured_products(
        brands=req_brands or None,
        category="Nẹp kính",
        series=series_filter,
        limit=10,
    )
    if not bead_matches:
        bead_matches = search_structured_products(
            category="Nẹp kính", series=series_filter, limit=8
        )

    lines: list[str] = [
        "[MODULE 03: MATERIAL INTELLIGENCE — TRA CỨU PHỤ KIỆN, KÍNH, GIOĂNG & NẸP ĐỒNG BỘ (NHÓM 14)]:",
        "BẮT BUỘC SỬ DỤNG DỮ LIỆU ĐỒNG BỘ TỪ CATALOGUE VÀ ĐƠN HÀNG DỰ ÁN DƯỚI ĐÂY:",
        "",
    ]

    if bead_matches:
        lines.extend(
            [
                f"### 1. Danh sách Mã Nẹp Kính / Sập Đồng bộ trong Catalogue ({series_filter or 'Tất cả hệ'})",
                "| Hình ảnh | Mã Nẹp / Sập | Thương hiệu | Hệ nhôm | Tên hàng hóa | Kích thước (mm) | Tỉ trọng (kg/m) | Nguồn Catalogue |",
                "| --- | --- | --- | --- | --- | --- | --- | --- |",
            ]
        )
        for b in bead_matches:
            img_md = f"![{b['code']}]({b['image_url']})" if b.get("image_url") else "—"
            lines.append(
                f"| {img_md} | **{b['code']}** | {b['brand']} | {b['series_system']} | {b['name']} | "
                f"{b['dimensions_raw'] or '—'} | **{b['weight_kg_m']} kg/m** | `{b['source_file']}` |"
            )

    lines.extend(
        [
            "",
            "### 2. Bảng Cấu hình Phụ kiện, Gioăng, Ke góc & Kính Đồng bộ Tiêu chuẩn (Xác nhận từ `DA00015.pdf` & `BV cửa A.ĐIỆP NINH BÌNH`)",
            "| Hệ Cửa / Sản phẩm | Phụ kiện Kim khí Đồng bộ | Loại Kính Phù hợp | Gioăng, Ke & Vật tư phụ |",
            "| --- | --- | --- | --- |",
            "| **Cửa đi mở quay 1–2–4 cánh (Hệ 55 / Hệ 65)** | Bản lề 3D/4D (3–4 chiếc/cánh), Khóa đa điểm hoặc đơn điểm, Chốt cánh phụ (`Kinlong` / `Cmech` / `Bogo`) | Kính dán an toàn `8.38mm`, `10.38mm`, Kính cường lực `8mm`/`10mm` hoặc Kính hộp `5-9-5mm` (kèm nẹp kính hộp) | Gioăng kép EPDM, Ke ép góc / Ke vĩnh cửu, Ke chống xệ, Keo silicone `Apollo` / `KCC Hàn Quốc` |",
            "| **Cửa sổ mở quay / mở hất (Hệ 55 / Hệ 65)** | Bản lề chữ A hoặc Bản lề góc `1D`, Tay nắm cài hoặc Khóa đa điểm, Thanh hạn vị chống gió | Kính dán an toàn `6.38mm`, `8.38mm` hoặc Kính hộp cách âm `19mm` (`DAISHIN` / `Hải Long` / `Việt Nhật`) | Gioăng EPDM chèn kính & khung cánh, Ke góc + Keo ép góc PU88 |",
            "| **Cửa đi / Cửa sổ mở trượt lùa (Hệ 93 / Hệ 55)** | Bánh xe đôi chịu lực, Khóa đa điểm lùa, Tay kéo âm + Chốt sập tự động | Kính dán an toàn `8.38mm` hoặc Kính cường lực `8mm`/`10mm` | Phớt lông chống bụi + Gioăng kính EPDM, Chốt chống nhấc cánh |",
            "| **Cửa lùa Hệ Slim Cover (Không ray dưới)** | Bộ phụ kiện lùa treo đồng bộ `OPK Slim Cover` (bánh xe giảm chấn 2 chiều, liên động cánh, tay nắm D có chốt) | Kính dán an toàn `8.38mm` trắng trong / kính sóng trang trí | Ke đúc đồng bộ hệ Slim, Gioăng chèn mảnh chuyên dụng |",
            "| **Cửa đi Hệ Thủy lực (Bản cánh 120–180mm)** | Bản lề sàn thủy lực (tải trọng 120–180kg), Ngõng trên/dưới, Khóa sàn, Tay nắm thủy lực dài 600–1200mm | Kính cường lực `10mm`/`12mm` hoặc Kính hộp nan đồng | Đế sập thủy lực (`QVTL03`, `QVTL06`), Ke vĩnh cửu gia cường góc |",
        ]
    )

    return "\n".join(lines)
