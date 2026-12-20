"""
Unified Intent Router (`app/agent/intent_router.py`) — Bộ Định tuyến Ý định Tự động cho Bosol AI.
Người dùng chỉ cần sử dụng 1 ô chat duy nhất; hệ thống tự động nhận diện câu hỏi thuộc
1 hoặc nhiều Module trong 6 Module Nghiệp vụ (21 Nhóm Câu hỏi) và thực thi công cụ Python tương ứng.
"""

import json
import re
from typing import Any
from app.db.database import get_connection
from app.agent.drawing_to_order_engine import build_complete_product_and_order_sheet
from app.agent.cutting_optimizer import run_cutting_optimization_tool
from app.agent.document_intelligence import (
    reconcile_order_with_drawing_and_catalog,
    compare_catalogue_versions_and_consistency,
    generate_catalog_statistics_report,
)
from app.agent.business_intelligence import (
    analyze_order_costs_and_sensitivity,
    analyze_customers_and_order_history,
)
from app.agent.operation_intelligence import (
    handle_operation_intelligence_query,
    run_qc_and_technical_advisory,
    lookup_synchronized_accessories_and_glass,
)


MODULE_METADATA: dict[str, str] = {
    "01_PRODUCT": "01. PRODUCT INTELLIGENCE (Tra cứu Mã hàng · Catalogue · Nhận diện Ảnh · Mặt cắt Tương đương)",
    "02_TECHNICAL": "02. TECHNICAL INTELLIGENCE (Bản vẽ Sản xuất · Dung sai QC · Tư vấn Kỹ thuật)",
    "03_MATERIAL": "03. MATERIAL INTELLIGENCE (Bóc tách BOM · Tính Khối lượng · Tối ưu Cắt 6m · Phụ kiện & Kính)",
    "04_OPERATION": "04. OPERATION INTELLIGENCE (Kho hàng · Nhà cung cấp · Tiến độ Sản xuất · Giao vận)",
    "05_BUSINESS": "05. BUSINESS INTELLIGENCE (Đơn hàng · Giá thành · Độ nhạy Giá · Lợi nhuận · Khách hàng)",
    "06_DOCUMENT": "06. DOCUMENT INTELLIGENCE (Đối chiếu Tài liệu · Phiên bản Catalogue · Báo cáo Tự động)",
}


def detect_active_modules(user_query: str) -> list[str]:
    """
    Phân tích câu hỏi của người dùng và trả về danh sách các Module nghiệp vụ cần kích hoạt.
    Một câu hỏi phức hợp có thể kích hoạt đồng thời nhiều Module.
    """
    q = (user_query or "").lower()
    active: list[str] = []

    # 1. Kiểm tra Module 03: MATERIAL INTELLIGENCE (Nhóm 11: Tối ưu cắt nhôm 1D & Nhóm 14: Phụ kiện/Kính đồng bộ)
    cutting_kw = (
        "tối ưu cắt",
        "tối ưu phương án cắt",
        "phương án cắt",
        "phiếu cắt",
        "sơ đồ cắt",
        "cắt mã",
        "cắt thanh",
        "nhôm thừa",
        "phế liệu",
        "tỷ lệ hao hụt",
        "hao hụt khi gia công",
        "tận dụng vật tư",
        "đoạn dài",
    )
    accessory_kw = (
        "phụ kiện",
        "loại gioăng",
        "bản lề",
        "kính 8mm",
        "kính 10mm",
        "kính hộp",
        "kính dán",
        "nẹp kính tương ứng",
        "vật tư đi kèm",
        "vật tư còn thiếu",
        "hoàn thiện bộ cửa",
    )
    if any(k in q for k in cutting_kw) or any(k in q for k in accessory_kw):
        active.append("03_MATERIAL")

    # 2. Kiểm tra Module 04: OPERATION INTELLIGENCE (Nhóm 9: Kho, Nhóm 10: NCC, Nhóm 12: Sản xuất, Nhóm 15: Giao hàng)
    operation_kw = (
        "tồn kho",
        "trong kho còn",
        "vị trí lưu kho",
        "mức tối thiểu",
        "xuất kho",
        "nhập kho",
        "nhà cung cấp",
        "lịch sử nhập",
        "giá nhập",
        "thời gian giao hàng",
        "nhập nguyên vật liệu",
        "quá trình sản xuất",
        "công đoạn nào",
        "chậm tiến độ",
        "năng lực sản xuất",
        "kế hoạch sản xuất",
        "tồn đọng",
        "giao trong ngày",
        "lịch giao hàng",
        "chi phí vận chuyển",
        "tài xế",
        "chưa được giao",
    )
    if any(k in q for k in operation_kw):
        active.append("04_OPERATION")

    # 3. Kiểm tra Module 05: BUSINESS INTELLIGENCE (Nhóm 16: Chi phí/Lợi nhuận, Nhóm 17: Khách hàng/Công nợ)
    business_kw = (
        "giá thành sản xuất",
        "tỷ suất lợi nhuận",
        "biên lợi nhuận",
        "giá vốn",
        "giá nhôm tăng",
        "giá nhôm giảm",
        "nguy cơ bị lỗ",
        "tỷ lệ chi phí",
        "giá bán tối thiểu",
        "doanh thu theo",
        "khách hàng trong đơn",
        "tổng giá trị đơn hàng của khách",
        "khách hàng nào",
        "công nợ",
        "chưa thanh toán",
        "chưa chuyển thành đơn",
        "so sánh giá trị đơn hàng",
    )
    if any(k in q for k in business_kw):
        active.append("05_BUSINESS")

    # 4. Kiểm tra Module 06: DOCUMENT INTELLIGENCE (Nhóm 18: Đối chiếu tài liệu, Nhóm 19: Phiên bản Catalogue, Nhóm 21: Báo cáo)
    document_kw = (
        "so sánh bản vẽ thiết kế và bản vẽ sản xuất",
        "đối chiếu mã hàng",
        "đối chiếu đơn hàng",
        "không đồng nhất",
        "so sánh nội dung hai file",
        "mâu thuẫn về độ dày",
        "mâu thuẫn",
        "phiên bản mới và phiên bản cũ",
        "hai phiên bản catalogue",
        "thay đổi thông số",
        "thay đổi tỉ trọng",
        "ngừng sản xuất",
        "bị trùng hoặc có thông tin không thống nhất",
        "không thống nhất giữa",
        "tạo bảng thống kê các mã nhôm",
        "thống kê các mã nhôm đang có",
        "báo cáo tổng hợp khối lượng",
    )
    if any(k in q for k in document_kw):
        active.append("06_DOCUMENT")

    # 5. Kiểm tra Module 02: TECHNICAL INTELLIGENCE (Nhóm 13: QC Sai lệch, Nhóm 20: Tư vấn kỹ thuật)
    technical_kw = (
        "sai lệch bao nhiêu",
        "so sánh kích thước thực tế",
        "kiểm tra bán kính uốn",
        "lỗi thường gặp",
        "cong vênh",
        "kiểm tra chất lượng",
        "kiểm tra qc",
        "dung sai",
        "sự khác nhau giữa hệ",
        "khi nào nên sử dụng",
        "xệ cánh",
        "thấm nước",
        "độ bền của cửa",
        "ưu nhược điểm giữa hệ",
        "cửa đi kích thước lớn",
    )
    if any(k in q for k in technical_kw):
        active.append("02_TECHNICAL")

    if not active:
        active.append("01_PRODUCT")

    return active


def run_unified_intent_workflows(user_query: str) -> tuple[list[str], list[str]]:
    """
    Thực thi các workflow Python chuyên sâu dựa trên ý định câu hỏi được nhận diện tự động.
    Trả về (active_module_labels, workflow_outputs).
    """
    q = (user_query or "").lower()
    active_modules = detect_active_modules(user_query)
    outputs: list[str] = []

    # 0. Kiểm tra nếu người dùng hỏi trực tiếp về 1 Cặp Bản vẽ - Đơn hàng (ví dụ: 1_BANVE, 2_DONHANG, cặp số 1...)
    m_pair = re.search(
        r"(?:(\d{1,2})\s*_\s*(?:banve|donhang)|cặp\s*(?:bản vẽ\s*)?(?:số\s*)?#?(\d{1,2})\b)",
        q,
    )
    if m_pair:
        pid = int(m_pair.group(1) or m_pair.group(2))
        with get_connection() as conn:
            row = conn.execute(
                "SELECT * FROM drawing_order_pairs WHERE pair_id = ?", (pid,)
            ).fetchone()
        if row:
            rec = dict(row)
            d_imgs = json.loads(rec.get("drawing_image_urls") or "[]")
            # Nếu cặp này chưa chạy VLM cache, tự động đọc từ ảnh đã xoay chuẩn và lưu vào DB
            if not (rec.get("drawing_extracted_text") or "").strip():
                from training.scripts.ingest_drawing_pairs import ingest_all_drawing_order_pairs
                from app.config import BASE_DIR
                from app.agent.drawing_to_order_engine import (
                    extract_cad_drawing_with_vlm,
                    extract_order_scan_with_vlm,
                    parse_extracted_drawing_specs,
                )
                from app.db.database import upsert_drawing_order_pair

                if d_imgs:
                    bv_img_path = BASE_DIR / "app" / d_imgs[0].lstrip("/")
                    if bv_img_path.exists():
                        rec["drawing_extracted_text"] = extract_cad_drawing_with_vlm(bv_img_path)
                o_imgs = json.loads(rec.get("order_image_urls") or "[]")
                if o_imgs and not (rec.get("order_extracted_text") or "").strip():
                    dh_img_path = BASE_DIR / "app" / o_imgs[0].lstrip("/")
                    if dh_img_path.exists():
                        rec["order_extracted_text"] = extract_order_scan_with_vlm(dh_img_path)
                specs = parse_extracted_drawing_specs(rec.get("drawing_extracted_text", ""))
                rec["customer_name"] = specs["khach_hang"]
                rec["aluminum_brand"] = specs["nhom"]
                rec["work_type"] = specs["ghi_chu"]
                rec["profile_codes"] = ",".join(specs["all_codes"])
                upsert_drawing_order_pair(rec)

            sheet = build_complete_product_and_order_sheet(
                vlm_drawing_text=rec.get("drawing_extracted_text", ""),
                file_md5=rec.get("drawing_md5", ""),
                filename=rec.get("drawing_filename", ""),
                image_urls=d_imgs,
            )
            if "02_TECHNICAL" not in active_modules:
                active_modules.insert(0, "02_TECHNICAL")
            outputs.append(sheet)

    # 1. Thực thi Module 03: Tối ưu cắt nhôm 1D (Nhóm 11) & Đồng bộ Phụ kiện/Kính (Nhóm 14)
    cut_res = run_cutting_optimization_tool(user_query)
    if cut_res:
        if "03_MATERIAL" not in active_modules:
            active_modules.insert(0, "03_MATERIAL")
        outputs.append(cut_res)

    accessory_kw = (
        "phụ kiện",
        "loại gioăng",
        "bản lề",
        "kính 8mm",
        "kính 10mm",
        "kính hộp",
        "nẹp kính tương ứng",
        "vật tư đi kèm",
        "vật tư còn thiếu",
        "hoàn thiện bộ cửa",
    )
    if any(k in q for k in accessory_kw):
        acc_res = lookup_synchronized_accessories_and_glass(user_query)
        if acc_res:
            outputs.append(acc_res)

    # 2. Thực thi Module 04: Kho, Nhà cung cấp, Sản xuất & Giao vận (Nhóm 9, 10, 12, 15)
    if "04_OPERATION" in active_modules:
        op_res = handle_operation_intelligence_query(user_query)
        if op_res:
            outputs.append(op_res)

    # 3. Thực thi Module 05: Phân tích Chi phí/Lợi nhuận (Nhóm 16) & Khách hàng/Công nợ (Nhóm 17)
    if "05_BUSINESS" in active_modules:
        cost_kw = (
            "giá thành",
            "chi phí",
            "lợi nhuận",
            "giá vốn",
            "giá nhôm tăng",
            "giá nhôm giảm",
            "lỗ vốn",
            "giá bán tối thiểu",
            "doanh thu",
        )
        cust_kw = (
            "khách hàng",
            "công nợ",
            "chưa thanh toán",
            "lịch sử báo giá",
            "đã từng đặt",
            "so sánh giá trị đơn hàng",
        )
        if any(k in q for k in cost_kw):
            outputs.append(analyze_order_costs_and_sensitivity(user_query))
        if any(k in q for k in cust_kw):
            outputs.append(analyze_customers_and_order_history(user_query))
        if not any(k in q for k in cost_kw) and not any(k in q for k in cust_kw):
            outputs.append(analyze_order_costs_and_sensitivity(user_query))

    # 4. Thực thi Module 06: Đối chiếu tài liệu (Nhóm 18), Phiên bản Catalogue (Nhóm 19), Thống kê (Nhóm 21)
    if "06_DOCUMENT" in active_modules:
        reconcile_kw = (
            "so sánh bản vẽ",
            "đối chiếu mã hàng",
            "đối chiếu đơn hàng",
            "không đồng nhất",
            "so sánh nội dung hai file",
            "phiếu xuất kho",
        )
        version_kw = (
            "phiên bản",
            "thay đổi thông số",
            "ngừng sản xuất",
            "thay đổi tỉ trọng",
            "bị trùng hoặc có thông tin không thống nhất",
            "không thống nhất",
            "mâu thuẫn",
        )
        stats_kw = (
            "thống kê các mã nhôm",
            "tạo bảng thống kê",
            "báo cáo tổng hợp",
        )
        if any(k in q for k in reconcile_kw):
            outputs.append(reconcile_order_with_drawing_and_catalog(user_query))
        if any(k in q for k in version_kw):
            outputs.append(compare_catalogue_versions_and_consistency(user_query))
        if any(k in q for k in stats_kw):
            outputs.append(generate_catalog_statistics_report(user_query))
        if not outputs:
            outputs.append(reconcile_order_with_drawing_and_catalog(user_query))

    # 5. Thực thi Module 02: Kiểm tra chất lượng QC (Nhóm 13) & Tư vấn kỹ thuật (Nhóm 20)
    if "02_TECHNICAL" in active_modules:
        qc_res = run_qc_and_technical_advisory(user_query)
        if qc_res:
            outputs.append(qc_res)

    labels = [MODULE_METADATA.get(m, m) for m in active_modules]
    return labels, [o for o in outputs if o]
