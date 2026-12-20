"""
Module 06 — DOCUMENT INTELLIGENCE (Nhóm 18, 19, 21):
- Nhóm 18: Kiểm tra, Đối chiếu & Phát hiện Sai lệch Tài liệu (Đơn hàng vs Bản vẽ sản xuất vs Catalogue).
- Nhóm 19: Quản lý Phiên bản Catalogue & Kiểm tra Tính nhất quán Dữ liệu Hàng hóa giữa 48 bộ Catalogue.
- Nhóm 21: Tự động Tạo Biểu mẫu & Báo cáo Thống kê Tổng hợp (sẵn sàng xuất ra Excel / CSV).
"""

import json
import re
from typing import Any
from app.db.database import get_connection, load_private_seed_data
from app.rag.technical_matcher import normalize_code_strict


def reconcile_order_with_drawing_and_catalog(query: str) -> str:
    """
    Nhóm 18: Đối chiếu chéo giữa Đơn hàng (order_ledger), Bản vẽ sản xuất
    và thông số chuẩn trong Catalogue (catalog_products) để phát hiện khớp / sai lệch.
    """
    q_lower = (query or "").lower()

    with get_connection() as conn:
        orders = [dict(r) for r in conn.execute("SELECT * FROM order_ledger ORDER BY order_code").fetchall()]

    if not orders:
        return ""

    private_data = load_private_seed_data()
    aliases: dict[str, str] = private_data.get("customer_aliases", {})
    drawing_links: dict[str, dict[str, str]] = private_data.get("drawing_links", {})

    # Xác định đơn hàng được hỏi (hoặc đối chiếu toàn bộ nếu không chỉ định 1 đơn cụ thể)
    target_orders = [
        o
        for o in orders
        if o["order_code"].lower() in q_lower
        or o["source_file"].lower() in q_lower
        or (o.get("customer_name") and o["customer_name"].lower() in q_lower)
        or (o.get("contact_person") and o["contact_person"].lower() in q_lower)
    ]
    if not target_orders:
        for alias_kw, mapped_code in aliases.items():
            if alias_kw in q_lower:
                target_orders = [o for o in orders if o["order_code"] == mapped_code]
                if target_orders:
                    break
    if not target_orders:
        linked_codes = set(drawing_links.keys())
        target_orders = [o for o in orders if o["order_code"] in linked_codes] or orders[:4]

    lines: list[str] = [
        "[MODULE 06: DOCUMENT INTELLIGENCE — ĐỐI CHIẾU TÀI LIỆU, BẢN VẼ & CATALOGUE (NHÓM 18)]:",
        "BẮT BUỘC SỬ DỤNG KẾT QUẢ ĐỐI CHIẾU CHÍNH XÁC DƯỚI ĐÂY ĐỂ TRẢ LỜI NGƯỜI DÙNG:",
        "",
        "### 1. Đối chiếu giữa Đơn hàng và Bản vẽ Sản xuất (`PDF_TEST`)",
    ]

    for o in target_orders:
        ocode = o["order_code"]
        dlink = drawing_links.get(ocode)
        if dlink:
            lines.extend(
                [
                    f"- **Đơn hàng `{ocode}` ({o['customer_name']} — File `{o['source_file']}`):**",
                    f"  + **Tài liệu đối chiếu:** `{dlink['drawing_file']}`",
                    f"  + **Thông số bản vẽ:** {dlink['drawing_spec']}",
                    f"  + **Kết luận đối chiếu:** **{dlink['status']}**",
                ]
            )

    lines.extend(
        [
            "",
            "### 2. Bảng Đối chiếu Mã hàng & Đơn trọng trong Đơn hàng so với Catalogue Chuẩn (`catalog_products`)",
            "| Mã đơn hàng | Mã vật tư trên Đơn | Tên hàng hóa | Đơn trọng Đơn hàng (kg/m) | Mã khớp trong Catalogue | Hãng Catalogue | Tỉ trọng Catalogue (kg/m) | Độ lệch & Đánh giá đối chiếu |",
            "| --- | --- | --- | --- | --- | --- | --- | --- |",
        ]
    )

    with get_connection() as conn:
        for o in target_orders:
            ocode = o["order_code"]
            mats = json.loads(o.get("materials_json") or "[]")
            for m in mats:
                m_code = m["code"]
                m_wt = float(m.get("unit_weight") or 0.0)
                norm_c = normalize_code_strict(m_code)
                # Tìm các mã tương ứng trong catalog_products (kể cả bỏ tiền tố SEC / TTC / D)
                base_norm = re.sub(r"^(?:sec|ttc)", "", norm_c)
                cat_rows = conn.execute(
                    """
                    SELECT code, brand, name, weight_kg_m, thickness_mm, source_file
                    FROM catalog_products
                    WHERE norm_code = ? OR norm_code = ? OR norm_code LIKE ?
                    ORDER BY ABS(weight_kg_m - ?) ASC
                    LIMIT 2
                    """,
                    (norm_c, base_norm, f"%{base_norm}%", m_wt),
                ).fetchall()

                if cat_rows:
                    best = dict(cat_rows[0])
                    cat_wt = float(best["weight_kg_m"] or 0.0)
                    diff = round(m_wt - cat_wt, 3)
                    if abs(diff) <= 0.05:
                        eval_str = f"Khớp chuẩn (Lệch `{diff:+.3f} kg/m`)"
                    else:
                        eval_str = f"**Chênh lệch `{diff:+.3f} kg/m`** (Cần kiểm tra lại độ dày thanh nhôm)"
                    lines.append(
                        f"| `{ocode}` | **{m_code}** | {m['name']} | `{m_wt:.3f}` | `{best['code']}` | {best['brand']} | `{cat_wt:.3f}` | {eval_str} |"
                    )
                else:
                    lines.append(
                        f"| `{ocode}` | **{m_code}** | {m['name']} | `{m_wt:.3f}` | *(Mã gia công riêng)* | {m.get('brand', '—')} | — | Mã hộp/đặt riêng theo đơn |"
                    )

    return "\n".join(lines)


def compare_catalogue_versions_and_consistency(query: str) -> str:
    """
    Nhóm 19: Quản lý Phiên bản Catalogue & Phát hiện các mã hàng bị trùng tên nhưng khác thông số
    (tỉ trọng / độ dày) giữa các phiên bản Catalogue hoặc giữa 48 bộ Catalogue trong hệ thống.
    """
    q_lower = (query or "").lower()
    lines: list[str] = [
        "[MODULE 06: DOCUMENT INTELLIGENCE — QUẢN LÝ PHIÊN BẢN CATALOGUE & KIỂM TRA NHẤT QUÁN DỮ LIỆU (NHÓM 19)]:",
        "BẮT BUỘC SỬ DỤNG BẢNG ĐỐI CHIẾU TỪ CƠ SỞ DỮ LIỆU SQL DƯỚI ĐÂY ĐỂ TRẢ LỜI:",
        "",
    ]

    with get_connection() as conn:
        # 1. Nếu người dùng hỏi cụ thể về 1 mã hàng (ví dụ: C3209, C3328, 65 701A...) giữa các catalogue
        specific_code = ""
        for m_code in re.finditer(
            r"(?:mã\s+(?:hàng\s+|nhôm\s+)?|cắt\s+)([A-Za-z0-9\.\*]+(?:[\s\-_]+[A-Za-z0-9\.\*]+)?)",
            query,
            flags=re.IGNORECASE,
        ):
            cand = m_code.group(1).strip().split()[0]
            if any(ch.isdigit() for ch in cand):
                specific_code = normalize_code_strict(cand)
                break

        if specific_code:
            rows = [
                dict(r)
                for r in conn.execute(
                    """
                    SELECT code, brand, name, dimensions_raw, thickness_mm, weight_kg_m, image_url, source_file
                    FROM catalog_products
                    WHERE norm_code = ? OR norm_code LIKE ?
                    ORDER BY weight_kg_m DESC
                    LIMIT 20
                    """,
                    (specific_code, f"%{specific_code}"),
                ).fetchall()
            ]
            if rows:
                lines.extend(
                    [
                        f"### 1. Đối chiếu Thông số Mã `{rows[0]['code']}` giữa các Phiên bản & Hãng Catalogue ({len(rows)} bản ghi)",
                        "| Hình ảnh | Mã hàng hóa | Thương hiệu | Tên thanh nhôm | Kích thước (mm) | Độ dày (mm) | Tỉ trọng (kg/m) | File Catalogue nguồn |",
                        "| --- | --- | --- | --- | --- | --- | --- | --- |",
                    ]
                )
                weights = [float(r["weight_kg_m"]) for r in rows if float(r["weight_kg_m"]) > 0]
                for r in rows:
                    img_md = f"![{r['code']}]({r['image_url']})" if r.get("image_url") else "—"
                    lines.append(
                        f"| {img_md} | **{r['code']}** | {r['brand']} | {r['name']} | {r['dimensions_raw'] or '—'} | {r['thickness_mm'] or '—'} | **{r['weight_kg_m']} kg/m** | `{r['source_file']}` |"
                    )
                if len(weights) >= 2:
                    min_w, max_w = min(weights), max(weights)
                    lines.append(
                        f"\n- **Nhận xét kỹ thuật:** Cùng gốc mã `{specific_code.upper()}`, tỉ trọng giữa các bộ Catalogue dao động từ **`{min_w} kg/m` đến `{max_w} kg/m`** (chênh lệch **`{round(max_w - min_w, 3)} kg/m`**, tương ứng sự khác biệt về độ dày thành nhôm từ `1.1–1.2mm` đến `1.4–2.0mm`)."
                    )

        # 2. Thống kê các mã hàng trùng tên nhưng có thông số Tỉ trọng (kg/m) không thống nhất giữa các hãng / phiên bản
        conflict_rows = [
            dict(r)
            for r in conn.execute(
                """
                SELECT norm_code,
                       MIN(code) AS sample_code,
                       MIN(name) AS sample_name,
                       COUNT(DISTINCT brand) AS brand_count,
                       COUNT(*) AS variant_count,
                       MIN(weight_kg_m) AS min_weight,
                       MAX(weight_kg_m) AS max_weight,
                       ROUND(MAX(weight_kg_m) - MIN(weight_kg_m), 3) AS weight_spread,
                       GROUP_CONCAT(DISTINCT brand || ' (' || weight_kg_m || 'kg/m)') AS brand_details
                FROM catalog_products
                WHERE weight_kg_m > 0 AND LENGTH(norm_code) >= 4
                GROUP BY norm_code
                HAVING COUNT(DISTINCT brand) >= 2 AND (MAX(weight_kg_m) - MIN(weight_kg_m)) >= 0.08
                ORDER BY brand_count DESC, weight_spread DESC
                LIMIT 15
                """
            ).fetchall()
        ]

        if conflict_rows:
            lines.extend(
                [
                    "",
                    "### 2. Danh sách các Mã hàng Trùng ký hiệu nhưng Khác biệt Tỉ trọng / Độ dày giữa các Hãng & Phiên bản Catalogue",
                    "| Mã hàng chuẩn | Tên thanh nhôm | Số hãng sử dụng | Tỉ trọng thấp nhất (kg/m) | Tỉ trọng cao nhất (kg/m) | Độ lệch tối đa (kg/m) | Chi tiết theo từng Hãng (kg/m) |",
                    "| --- | --- | --- | --- | --- | --- | --- |",
                ]
            )
            for cr in conflict_rows:
                details = (cr["brand_details"] or "")
                if len(details) > 120:
                    details = details[:117] + "..."
                lines.append(
                    f"| **{cr['sample_code']}** | {cr['sample_name']} | {cr['brand_count']} hãng | `{cr['min_weight']}` | `{cr['max_weight']}` | **`+{cr['weight_spread']} kg/m`** | {details} |"
                )

    return "\n".join(lines)


def generate_catalog_statistics_report(query: str = "") -> str:
    """
    Nhóm 21: Tự động tạo Bảng Báo cáo Thống kê tổng hợp toàn bộ các mã nhôm trong 48 bộ Catalogue
    (6.979 mặt cắt) theo từng Thương hiệu và Hệ nhôm, hỗ trợ tải trực tiếp ra Excel (.csv).
    """
    with get_connection() as conn:
        brand_stats = [
            dict(r)
            for r in conn.execute(
                """
                SELECT brand,
                       COUNT(*) AS total_profiles,
                       COUNT(DISTINCT series_system) AS total_series,
                       ROUND(AVG(CASE WHEN weight_kg_m > 0 THEN weight_kg_m END), 3) AS avg_weight,
                       ROUND(MIN(CASE WHEN weight_kg_m > 0 THEN weight_kg_m END), 3) AS min_weight,
                       ROUND(MAX(weight_kg_m), 3) AS max_weight,
                       COUNT(DISTINCT source_file) AS file_count
                FROM catalog_products
                GROUP BY brand
                ORDER BY total_profiles DESC
                """
            ).fetchall()
        ]

        series_stats = [
            dict(r)
            for r in conn.execute(
                """
                SELECT series_system,
                       COUNT(*) AS total_profiles,
                       COUNT(DISTINCT brand) AS brand_count,
                       ROUND(AVG(CASE WHEN weight_kg_m > 0 THEN weight_kg_m END), 3) AS avg_weight
                FROM catalog_products
                GROUP BY series_system
                ORDER BY total_profiles DESC
                """
            ).fetchall()
        ]

    total_all = sum(int(b["total_profiles"]) for b in brand_stats)

    lines: list[str] = [
        "[MODULE 06: DOCUMENT INTELLIGENCE — BÁO CÁO THỐNG KÊ TỔNG HỢP KHO CATALOGUE & BIỂU MẪU EXCEL (NHÓM 21)]:",
        f"BẮT BUỘC SỬ DỤNG BẢNG THỐNG KÊ CHÍNH XÁC ({total_all} MÃ MẶT CẮT TRONG 48 BỘ CATALOGUE) DƯỚI ĐÂY:",
        "",
        f"### 1. Bảng Thống kê Tổng hợp `{total_all:,}` Mã Nhôm theo Thương hiệu (Có thể bấm nút 'Tải bảng (.csv / Excel)' ở góc bảng)",
        "| STT | Thương hiệu Nhôm | Số lượng Mã mặt cắt | Số Hệ nhôm | Tỉ trọng TB (kg/m) | Dải tỉ trọng Min – Max (kg/m) | Số file Catalogue |",
        "| --- | --- | --- | --- | --- | --- | --- |",
    ]

    for idx, b in enumerate(brand_stats, start=1):
        avg_w = f"{b['avg_weight']:.3f}" if b["avg_weight"] else "—"
        min_w = f"{b['min_weight']:.2f}" if b["min_weight"] else "—"
        max_w = f"{b['max_weight']:.2f}" if b["max_weight"] else "—"
        lines.append(
            f"| {idx} | **{b['brand']}** | **{b['total_profiles']}** | {b['total_series']} | {avg_w} | {min_w} – {max_w} | {b['file_count']} |"
        )

    lines.extend(
        [
            "",
            "### 2. Bảng Thống kê Phân bổ theo Hệ Nhôm Kỹ thuật",
            "| Hệ nhôm | Tổng số Mã mặt cắt | Số Thương hiệu có hệ này | Tỉ trọng Trung bình (kg/m) |",
            "| --- | --- | --- | --- |",
        ]
    )
    for s in series_stats:
        avg_w = f"{s['avg_weight']:.3f}" if s["avg_weight"] else "—"
        lines.append(
            f"| **{s['series_system']}** | **{s['total_profiles']}** | {s['brand_count']} hãng | {avg_w} |"
        )

    return "\n".join(lines)
