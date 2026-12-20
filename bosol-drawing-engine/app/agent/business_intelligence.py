"""
Module 05 — BUSINESS INTELLIGENCE (Nhóm 16 & 17):
- Nhóm 16: Phân tích Chi phí Sản xuất, Cơ cấu Giá thành (Vật tư / Nhân công uốn / Gia công cắt ghép),
  Độ nhạy Giá nguyên liệu (What-if Analysis: Giá nhôm tăng/giảm X%) và Tính Giá bán theo Biên lợi nhuận mục tiêu.
- Nhóm 17: Quản lý Khách hàng, Lịch sử Đơn hàng & Kiểm soát Giới hạn Dữ liệu Công nợ / Giá vốn.
"""

import re
from typing import Any
from app.db.database import get_connection, load_private_seed_data


def analyze_order_costs_and_sensitivity(query: str) -> str:
    """
    Nhóm 16: Phân tích cơ cấu chi phí các đơn hàng trong order_ledger, tính độ nhạy khi giá nhôm biến động X%
    và tính mức giá bán tối thiểu để đạt biên lợi nhuận mục tiêu.
    """
    q_lower = (query or "").lower()

    with get_connection() as conn:
        orders = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM order_ledger ORDER BY total_payment_vnd DESC"
            ).fetchall()
        ]

    if not orders:
        return ""

    # Kiểm tra tỷ lệ % biến động giá nhôm hoặc % biên lợi nhuận mục tiêu trong câu hỏi
    pct_val = 5.0
    m_pct = re.search(r"(\d+(?:[.,]\d+)?)\s*%", q_lower)
    if m_pct:
        pct_val = float(m_pct.group(1).replace(",", "."))

    is_margin_query = any(
        k in q_lower for k in ("lợi nhuận", "biên lợi nhuận", "giá bán tối thiểu", "lãi")
    )
    target_margin_pct = pct_val if is_margin_query and 1.0 <= pct_val <= 80.0 else 15.0
    price_change_pct = pct_val if not is_margin_query and 0.5 <= pct_val <= 100.0 else 5.0

    lines: list[str] = [
        "[MODULE 05: BUSINESS INTELLIGENCE — PHÂN TÍCH CƠ CẤU CHI PHÍ, ĐỘ NHẠY GIÁ NHÔM & BIÊN LỢI NHUẬN (NHÓM 16)]:",
        "BẮT BUỘC SỬ DỤNG SỐ LIỆU TÍNH TOÁN CHÍNH XÁC BẰNG PYTHON DƯỚI ĐÂY ĐỂ TRẢ LỜI NGƯỜI DÙNG:",
        "",
        "### 1. Bảng Phân tích Cơ cấu Giá thành theo Từng Đơn hàng (`PDF_TEST`)",
        "| Mã đơn | Khách hàng | Chi phí Vật tư Nhôm (VNĐ / %) | Nhân công Uốn vòm (VNĐ / %) | Nhân công Cắt ghép (VNĐ / %) | Tổng trước thuế (VNĐ) | Thuế VAT (VNĐ) | Tổng Thanh toán (VNĐ) |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]

    for o in orders:
        sub = float(o["subtotal_vnd"] or 1.0)
        mat = float(o["material_cost_vnd"] or 0.0)
        bend = float(o["bending_labor_vnd"] or 0.0)
        assm = float(o["assembly_labor_vnd"] or 0.0)
        vat = float(o["vat_vnd"] or 0.0)
        tot = float(o["total_payment_vnd"] or 0.0)

        mat_pct = (mat / sub) * 100.0 if sub > 0 else 0.0
        bend_pct = (bend / sub) * 100.0 if sub > 0 else 0.0
        assm_pct = (assm / sub) * 100.0 if sub > 0 else 0.0

        lines.append(
            f"| **{o['order_code']}** | {o['customer_name']} | "
            f"{mat:,.0f} ({mat_pct:.1f}%) | {bend:,.0f} ({bend_pct:.1f}%) | "
            f"{assm:,.0f} ({assm_pct:.1f}%) | **{sub:,.0f}** | {vat:,.0f} | **{tot:,.0f}** |"
        )

    # 2. Phân tích độ nhạy khi giá nguyên liệu nhôm tăng X% và Giá bán tối thiểu để đạt biên lợi nhuận mục tiêu
    lines.extend(
        [
            "",
            f"### 2. Phân tích Độ nhạy Giá Nhôm (`+{price_change_pct:g}%`) & Giá bán Tối thiểu đạt Biên lợi nhuận `{target_margin_pct:g}%`",
            f"| Mã đơn | Khối lượng Nhôm (kg) | Chi phí Vật tư hiện tại (VNĐ) | Chi phí tăng thêm khi Nhôm tăng +{price_change_pct:g}% (VNĐ) | Tổng giá thành mới trước thuế (VNĐ) | Giá bán tối thiểu để đạt Lợi nhuận {target_margin_pct:g}% (VNĐ) |",
            "| --- | --- | --- | --- | --- | --- |",
        ]
    )

    total_mat_now = 0.0
    total_delta = 0.0
    for o in orders:
        mat = float(o["material_cost_vnd"] or 0.0)
        sub = float(o["subtotal_vnd"] or 0.0)
        wt = float(o["material_weight_kg"] or 0.0)
        delta_mat = round(mat * (price_change_pct / 100.0), 0)
        new_sub = sub + delta_mat
        # Giá bán tối thiểu để đạt biên lợi nhuận gộp target_margin_pct% trên doanh thu: Revenue = Cost / (1 - margin)
        min_selling_price = round(sub / (1.0 - target_margin_pct / 100.0), 0)
        total_mat_now += mat
        total_delta += delta_mat
        wt_str = f"{wt:.2f} kg" if wt > 0 else "Hợp đồng trọn gói (m2)"
        lines.append(
            f"| **{o['order_code']}** | {wt_str} | {mat:,.0f} | **+{delta_mat:,.0f} VNĐ** | **{new_sub:,.0f} VNĐ** | **{min_selling_price:,.0f} VNĐ** |"
        )

    total_kg = sum(float(x["material_weight_kg"] or 0.0) for x in orders)
    lines.extend(
        [
            f"| **TỔNG CỘNG ({len(orders)} ĐƠN)** | **{total_kg:.2f} kg** | **{total_mat_now:,.0f}** | **+{total_delta:,.0f} VNĐ** | **{(sum(float(x['subtotal_vnd']) for x in orders) + total_delta):,.0f} VNĐ** | — |",
            "",
            "> **Lưu ý Quản trị & Giới hạn Dữ liệu (Data Boundary):**",
            "> - Các số liệu trên được trích xuất chính xác từ **Đơn giá bán/dự trù trên các Đơn hàng thực tế** đã nạp trong hệ thống local.",
            "> - Hệ thống **không tự ý lấy đơn giá xuất trên báo giá làm Giá vốn nhập kho (COGS)**. Để tính lợi nhuận ròng thực tế theo từng mã hàng hoặc chi phí vận chuyển thực tế, bạn có thể nạp bảng Excel *Giá vốn nhập kho / Chi phí vận chuyển* vào hệ thống.",
        ]
    )

    return "\n".join(lines)


def analyze_customers_and_order_history(query: str) -> str:
    """
    Nhóm 17: Quản lý Khách hàng, Thống kê Giá trị Đơn hàng, Hệ nhôm sử dụng & Kiểm tra Công nợ.
    """
    with get_connection() as conn:
        orders = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM order_ledger ORDER BY total_payment_vnd DESC"
            ).fetchall()
        ]

    if not orders:
        return ""

    total_rev = sum(float(o["total_payment_vnd"] or 0.0) for o in orders)
    total_wt = sum(float(o["material_weight_kg"] or 0.0) for o in orders)
    private_data = load_private_seed_data()
    drawing_notes = private_data.get("customer_drawing_notes", [])
    payment_note = private_data.get(
        "payment_terms_note",
        "> - Theo điều khoản hợp đồng nội bộ: *\"Tạm ứng nguyên vật liệu trước khi gia công; Thanh toán đủ trước khi xuất xưởng\"*.",
    )

    lines: list[str] = [
        "[MODULE 05: BUSINESS INTELLIGENCE — QUẢN LÝ KHÁCH HÀNG & LỊCH SỬ ĐƠN HÀNG (NHÓM 17)]:",
        "BẮT BUỘC SỬ DỤNG BẢNG TỔNG HỢP KHÁCH HÀNG & ĐƠN HÀNG CHÍNH XÁC DƯỚI ĐÂY:",
        "",
        "### 1. Bảng Thống kê Khách hàng & Giá trị Đơn hàng",
        "| STT | Mã đơn | Ngày đặt | Tên Khách hàng / Đơn vị | Người liên hệ & SĐT | Nhân viên phụ trách | Hệ nhôm sử dụng | Khối lượng (kg) | Tổng Thanh toán (đã gồm VAT) |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ]

    for idx, o in enumerate(orders, start=1):
        wt_str = f"{o['material_weight_kg']:.2f} kg" if float(o["material_weight_kg"] or 0) > 0 else f"{o['assembly_m2']:.2f} m2"
        lines.append(
            f"| {idx} | **{o['order_code']}** | {o['order_date']} | **{o['customer_name']}** ({o['address']}) | "
            f"{o['contact_person']} ({o['phone']}) | {o['sales_rep']} | {o['aluminum_brand_system']} | "
            f"{wt_str} | **{float(o['total_payment_vnd']):,.0f} VNĐ** |"
        )

    lines.append(
        f"| — | **TỔNG CỘNG** | — | **{len(orders)} Khách hàng / Đơn hàng** | — | — | — | **{total_wt:.2f} kg** | **{total_rev:,.0f} VNĐ** |"
    )

    if drawing_notes:
        lines.extend(
            [
                "",
                "### 2. Danh sách Khách hàng có Bản vẽ Thiết kế / Sản xuất trong Kho Local",
                *drawing_notes,
            ]
        )

    lines.extend(
        [
            "",
            "> **Lưu ý về Công nợ & Thanh toán (Data Boundary):**",
            payment_note,
            "> - Hiện hệ thống **chưa được kết nối với sổ phụ ngân hàng / bảng theo dõi công nợ thực thu (Accounts Receivable)**. Vì vậy Bosol chỉ thống kê giá trị phải thu theo đơn hàng mà không tự suy đoán khách hàng nào còn nợ quá hạn.",
        ]
    )

    return "\n".join(lines)
