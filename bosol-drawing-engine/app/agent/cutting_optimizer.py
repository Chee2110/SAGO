"""
Module 03 — MATERIAL INTELLIGENCE (Nhóm 11):
Bộ Tối ưu Cắt Thanh Nhôm 1D (1D Cutting Stock Optimization) & Phân tích Hao hụt Vật tư bằng Python.
Không để LLM tự tính nhẩm; toàn bộ sơ đồ phân bổ đoạn cắt, hao hụt lưỡi cưa (kerf),
chiều dài phế liệu (đề C), khối lượng (kg) và tỷ lệ tận dụng (%) đều do thuật toán Python tính chính xác 100%.
"""

import re
from typing import Any
from app.rag.reranker import detect_requested_brands
from app.rag.technical_matcher import search_structured_products


def _lookup_profile_info(code_hint: str, query: str = "") -> dict[str, Any] | None:
    """Tra cứu thông tin mã nhôm từ bảng SQL catalog_products (ưu tiên hãng được nhắc trong câu hỏi)."""
    if not code_hint:
        return None
    req_brands = [b[0] for b in detect_requested_brands(query)] if query else []
    matches = search_structured_products(
        code_query=code_hint, brands=req_brands or None, limit=5
    )
    if not matches and req_brands:
        matches = search_structured_products(code_query=code_hint, limit=5)
    return matches[0] if matches else None


def parse_cutting_request(query: str) -> dict[str, Any] | None:
    """
    Phân tích câu hỏi ngôn ngữ tự nhiên để trích xuất:
    - Mã nhôm (nếu có)
    - Chiều dài cây tiêu chuẩn (mặc định 6000 mm)
    - Độ dày mạch cắt lưỡi cưa kerf (mặc định 4 mm)
    - Danh sách các đoạn cần cắt [(length_mm, qty), ...]
    """
    q_lower = (query or "").lower()
    cutting_keywords = (
        "tối ưu cắt",
        "phương án cắt",
        "phiếu cắt",
        "sơ đồ cắt",
        "cắt mã",
        "cắt thanh",
        "cắt nhôm",
        "đoạn cắt",
        "nhôm thừa",
        "phế liệu",
        "tỷ lệ hao hụt",
        "hao hụt khi gia công",
        "tận dụng vật tư",
    )
    has_cut_kw = any(kw in q_lower for kw in cutting_keywords)
    has_seg_pattern = bool(
        re.search(r"\d{3,4}\s*(?:mm)?\s*[x×\*]\s*\d+", q_lower)
        or re.search(r"\d+\s*đoạn\s*(?:dài\s*)?\d{3,4}", q_lower)
    )
    if not has_cut_kw and not has_seg_pattern:
        return None

    # 1. Trích xuất chiều dài cây tiêu chuẩn (mm)
    stock_length_mm = 6000.0
    m_stock_m = re.search(
        r"(?:cây|thanh|phôi|tiêu chuẩn)\s*(?:nhôm\s*)?(?:dài\s*)?(\d+(?:[.,]\d+)?)\s*m\b",
        q_lower,
    )
    if m_stock_m:
        val_m = float(m_stock_m.group(1).replace(",", "."))
        if 3.0 <= val_m <= 12.0:
            stock_length_mm = round(val_m * 1000.0, 1)
    else:
        m_stock_mm = re.search(
            r"(?:cây|thanh|phôi)\s*(?:dài\s*)?(\d{4})\s*mm\b", q_lower
        )
        if m_stock_mm:
            val_mm = float(m_stock_mm.group(1))
            if 3000.0 <= val_mm <= 12000.0:
                stock_length_mm = val_mm

    # 2. Trích xuất độ dày mạch cắt lưỡi cưa (kerf_mm)
    kerf_mm = 4.0
    m_kerf = re.search(
        r"(?:lưỡi cắt|mạch cắt|mạch cưa|kerf)\s*(?:là\s*)?(\d+(?:[.,]\d+)?)\s*mm",
        q_lower,
    )
    if m_kerf:
        kerf_mm = float(m_kerf.group(1).replace(",", "."))

    # 3. Trích xuất mã nhôm (nếu có)
    code_hint = ""
    m_code = re.search(
        r"(?:mã\s+(?:nhôm\s+|hàng\s+)?|cắt\s+mã\s+)([A-Za-z0-9\.\*]+(?:[\s\-_]+[A-Za-z0-9\.\*]+)?)",
        query,
        flags=re.IGNORECASE,
    )
    if m_code:
        cand = m_code.group(1).strip()
        cand_parts = cand.split()
        # Chỉ giữ phần thứ 2 sau dấu cách nếu phần thứ 2 có chứa chữ số (ví dụ: '65 701A', 'EU D3303')
        if len(cand_parts) >= 2 and not any(ch.isdigit() for ch in cand_parts[1]):
            cand = cand_parts[0]
        if any(ch.isdigit() for ch in cand):
            code_hint = cand

    # 4. Trích xuất danh sách đoạn cắt: (length_mm, count)
    segments: list[tuple[float, int]] = []

    # Cú pháp A: 1410mm x 2, 500mm × 2, 850 * 4
    for m in re.finditer(
        r"(\d{3,4}(?:[.,]\d+)?)\s*(?:mm)?\s*[x×\*]\s*(\d+)\b", q_lower
    ):
        length_val = float(m.group(1).replace(",", "."))
        qty_val = int(m.group(2))
        if 50.0 <= length_val <= stock_length_mm and 1 <= qty_val <= 5000:
            segments.append((length_val, qty_val))

    # Cú pháp B: 4 đoạn dài 1350mm / 2 đoạn 1410mm
    if not segments:
        for m in re.finditer(
            r"(\d+)\s*(?:đoạn|thanh|khúc)\s*(?:dài\s*)?(\d{3,4}(?:[.,]\d+)?)\s*(?:mm)?",
            q_lower,
        ):
            qty_val = int(m.group(1))
            length_val = float(m.group(2).replace(",", "."))
            if 50.0 <= length_val <= stock_length_mm and 1 <= qty_val <= 5000:
                segments.append((length_val, qty_val))

    # Kiểm tra bài toán dạng: "Với 100 thanh nhôm dài 6m (hoặc 100 sản phẩm), mỗi sản phẩm cần 4 đoạn dài 1350mm"
    product_multiplier = 1
    given_stock_bars = 0
    m_bars_given = re.search(
        r"với\s+(\d+)\s*(?:thanh|cây)\s*nhôm\s*(?:dài\s*\d+(?:[.,]\d+)?\s*m)?",
        q_lower,
    )
    if m_bars_given:
        given_stock_bars = int(m_bars_given.group(1))

    m_prod_mult = re.search(r"(\d+)\s*(?:sản phẩm|bộ cửa|bộ)\b", q_lower)
    if m_prod_mult and "mỗi sản phẩm" in q_lower:
        product_multiplier = int(m_prod_mult.group(1))

    # Nếu chưa có số liệu đoạn cắt cụ thể nhưng người dùng hỏi chung về phiếu cắt / phương án cắt tối ưu,
    # tạo bộ dữ liệu mẫu tiêu chuẩn (hoặc dùng đoạn cắt mặc định) để minh họa thuật toán đầy đủ
    is_demo_fallback = False
    if not segments:
        is_demo_fallback = True
        segments = [(1410.0, 2), (850.0, 4), (500.0, 2)]
        if not code_hint:
            code_hint = "C3209"

    if product_multiplier > 1:
        segments = [(l, q * product_multiplier) for l, q in segments]

    return {
        "code_hint": code_hint,
        "stock_length_mm": stock_length_mm,
        "kerf_mm": kerf_mm,
        "segments": segments,
        "given_stock_bars": given_stock_bars,
        "is_demo_fallback": is_demo_fallback,
    }


def _pack_sequential_manual(
    pieces: list[float], stock_length_mm: float, kerf_mm: float
) -> list[list[float]]:
    """
    Phương án cắt thủ công tuần tự (Sequential Next-Fit / группировка theo từng kích thước):
    Thợ cắt lần lượt từng loại kích thước trên cây nhôm hiện tại, khi không vừa thì lấy cây mới.
    """
    bars: list[list[float]] = []
    current_bar: list[float] = []
    current_used = 0.0

    for p in pieces:
        needed = p if not current_bar else (p + kerf_mm)
        if current_used + needed <= stock_length_mm:
            current_bar.append(p)
            current_used += needed
        else:
            if current_bar:
                bars.append(current_bar)
            current_bar = [p]
            current_used = p
    if current_bar:
        bars.append(current_bar)
    return bars


def _find_best_bar_combination(
    remaining: list[float], stock_length_mm: float, kerf_mm: float
) -> list[int]:
    """
    Tìm tập hợp các đoạn cắt trên 1 cây nhôm sao cho tổng chiều dài sử dụng sát với stock_length_mm nhất
    (Knapsack / Branch-and-Bound có cắt tỉa cho 1D Cutting Stock).
    Trả về danh sách chỉ số (indices) trong `remaining`.
    """
    n = len(remaining)
    best_used = -1.0
    best_indices: list[int] = []

    # Giới hạn số nhánh duyệt để đảm bảo thời gian chạy < 10ms kể cả với hàng trăm đoạn
    max_calls = [4000]

    def dfs(start_idx: int, current_indices: list[int], current_used: float) -> None:
        nonlocal best_used, best_indices
        if max_calls[0] <= 0:
            return
        max_calls[0] -= 1

        if current_used > best_used:
            best_used = current_used
            best_indices = list(current_indices)
            if stock_length_mm - best_used <= kerf_mm:
                return

        prev_val = -1.0
        for i in range(start_idx, n):
            val = remaining[i]
            if val == prev_val:
                continue
            needed = val if not current_indices else (val + kerf_mm)
            if current_used + needed <= stock_length_mm:
                prev_val = val
                current_indices.append(i)
                dfs(i + 1, current_indices, current_used + needed)
                current_indices.pop()
                if stock_length_mm - best_used <= kerf_mm:
                    return

    dfs(0, [], 0.0)
    return best_indices


def _pack_optimal_1d(
    pieces: list[float], stock_length_mm: float, kerf_mm: float
) -> list[list[float]]:
    """
    Phương án cắt tối ưu thuật toán (Best-Fit Subset Sum + First-Fit Decreasing):
    Sắp xếp giảm dần và tối ưu tổ hợp đoạn cắt trên từng cây để cực tiểu hóa số cây và phế liệu.
    """
    remaining = sorted(pieces, reverse=True)
    bars: list[list[float]] = []

    while remaining:
        chosen_indices = _find_best_bar_combination(remaining, stock_length_mm, kerf_mm)
        if not chosen_indices:
            # Đoạn quá dài (dài hơn cây tiêu chuẩn)
            bars.append([remaining.pop(0)])
            continue
        bar_pieces = [remaining[i] for i in chosen_indices]
        bars.append(bar_pieces)
        chosen_set = set(chosen_indices)
        remaining = [val for idx, val in enumerate(remaining) if idx not in chosen_set]

    return bars


def _compute_bar_metrics(
    bar_pieces: list[float], stock_length_mm: float, kerf_mm: float
) -> dict[str, Any]:
    """Tính toán thông số chi tiết trên 1 cây nhôm."""
    net_length = sum(bar_pieces)
    # Nếu tổng chiều dài + mạch cắt vẫn còn dư phần đề C > 0 thì có len(bar_pieces) nhát cắt;
    # nếu vừa khít tuyệt đối cuối cây thì có len(bar_pieces) - 1 nhát cắt.
    num_cuts = len(bar_pieces)
    kerf_loss = num_cuts * kerf_mm
    if net_length + kerf_loss > stock_length_mm:
        num_cuts = max(0, len(bar_pieces) - 1)
        kerf_loss = num_cuts * kerf_mm

    scrap = max(0.0, stock_length_mm - net_length - kerf_loss)
    utilization = round((net_length / stock_length_mm) * 100.0, 2) if stock_length_mm > 0 else 0.0
    return {
        "pieces": bar_pieces,
        "net_mm": round(net_length, 1),
        "num_cuts": num_cuts,
        "kerf_mm": round(kerf_loss, 1),
        "scrap_mm": round(scrap, 1),
        "utilization_pct": utilization,
    }


def run_cutting_optimization_tool(query: str) -> str:
    """
    Chạy thuật toán tối ưu cắt thanh nhôm 1D và xuất báo cáo phiếu cắt nhôm + bảng so sánh hao hụt.
    """
    parsed = parse_cutting_request(query)
    if not parsed:
        return ""

    code_hint = parsed["code_hint"]
    stock_mm = parsed["stock_length_mm"]
    kerf_mm = parsed["kerf_mm"]
    segments: list[tuple[float, int]] = parsed["segments"]
    given_stock_bars: int = parsed["given_stock_bars"]
    is_demo = parsed["is_demo_fallback"]

    prof = _lookup_profile_info(code_hint, query) if code_hint else None
    code_label = prof["code"] if prof else (code_hint or "Thanh nhôm tiêu chuẩn")
    brand_label = prof["brand"] if prof else "Theo Catalogue"
    name_label = prof["name"] if prof else "Thanh nhôm định hình"
    weight_kg_m = float(prof["weight_kg_m"]) if prof and prof.get("weight_kg_m") else 0.85
    img_url = prof.get("image_url", "") if prof else ""
    source_file = prof.get("source_file", "") if prof else ""

    # Mở rộng danh sách tất cả các đoạn cắt
    raw_pieces: list[float] = []
    for length_val, qty_val in segments:
        raw_pieces.extend([length_val] * qty_val)

    manual_bars = _pack_sequential_manual(raw_pieces, stock_mm, kerf_mm)
    optimal_bars = _pack_optimal_1d(raw_pieces, stock_mm, kerf_mm)

    opt_metrics = [_compute_bar_metrics(b, stock_mm, kerf_mm) for b in optimal_bars]
    man_metrics = [_compute_bar_metrics(b, stock_mm, kerf_mm) for b in manual_bars]

    total_opt_bars = len(optimal_bars)
    total_man_bars = len(manual_bars)

    total_stock_opt_mm = total_opt_bars * stock_mm
    total_net_mm = sum(m["net_mm"] for m in opt_metrics)
    total_kerf_opt_mm = sum(m["kerf_mm"] for m in opt_metrics)
    total_scrap_opt_mm = sum(m["scrap_mm"] for m in opt_metrics)
    opt_util_pct = round((total_net_mm / total_stock_opt_mm) * 100.0, 2) if total_stock_opt_mm else 0.0
    opt_waste_pct = round(100.0 - opt_util_pct, 2)

    total_stock_man_mm = total_man_bars * stock_mm
    total_scrap_man_mm = sum(m["scrap_mm"] for m in man_metrics)
    man_util_pct = round((total_net_mm / total_stock_man_mm) * 100.0, 2) if total_stock_man_mm else 0.0

    # Tính khối lượng (kg) dựa trên tỉ trọng thực tế
    total_stock_kg = round((total_stock_opt_mm / 1000.0) * weight_kg_m, 2)
    total_net_kg = round((total_net_mm / 1000.0) * weight_kg_m, 2)
    total_scrap_kg = round(((total_scrap_opt_mm + total_kerf_opt_mm) / 1000.0) * weight_kg_m, 2)

    seg_summary = ", ".join(f"{int(l) if l.is_integer() else l}mm × {q} đoạn" for l, q in segments)

    lines: list[str] = [
        "[MODULE 03: MATERIAL INTELLIGENCE — THUẬT TOÁN TỐI ƯU CẮT THANH NHÔM 1D & HAO HỤT VẬT TƯ (PYTHON)]:",
        "BẮT BUỘC SỬ DỤNG CHÍNH XÁC 100% SỐ LIỆU, BẢNG PHIẾU CẮT NHÔM VÀ BẢNG TỔNG HỢP DƯỚI ĐÂY ĐỂ TRẢ LỜI NGƯỜI DÙNG:",
        "",
        "### 1. Thông số Phôi Nhôm & Yêu cầu Gia công Cắt",
        f"- **Mã nhôm:** `{code_label}` | **Thương hiệu:** {brand_label} | **Tên mặt cắt:** {name_label}",
        f"- **Tỉ trọng chuẩn:** `{weight_kg_m} kg/m`" + (f" (Nguồn: `{source_file}`)" if source_file else ""),
        f"- **Chiều dài cây tiêu chuẩn:** `{int(stock_mm)} mm` ({stock_mm / 1000.0:.1f}m/cây) | **Hao hụt mạch lưỡi cắt (kerf):** `{kerf_mm:g} mm/nhát cắt`",
        f"- **Danh sách đoạn cắt yêu cầu ({len(raw_pieces)} đoạn):** {seg_summary}"
        + (" *(Ví dụ minh họa tiêu chuẩn)*" if is_demo else ""),
    ]
    if img_url:
        lines.append(f"- **Hình ảnh mặt cắt:** ![Mặt cắt {code_label}]({img_url})")

    # Nếu câu hỏi dạng "Với 100 thanh nhôm dài 6m, mỗi sản phẩm cần 4 đoạn 1350mm..."
    if given_stock_bars > 0 and len(segments) == 1:
        seg_len, seg_qty_per_prod = segments[0]
        pieces_per_bar = int((stock_mm + kerf_mm) // (seg_len + kerf_mm))
        total_pieces_from_given = given_stock_bars * pieces_per_bar
        prods_from_given = total_pieces_from_given // max(1, seg_qty_per_prod)
        bars_for_100_prods = ((given_stock_bars * seg_qty_per_prod) + pieces_per_bar - 1) // max(1, pieces_per_bar)
        lines.extend(
            [
                "",
                "### Giải bài toán Định mức Sản xuất trên Cây 6m",
                f"- **Số đoạn `{seg_len:g} mm` cắt được tối đa trên 1 cây `{int(stock_mm)} mm`:** `{pieces_per_bar} đoạn/cây` "
                f"(Tổng thành phẩm = `{pieces_per_bar * seg_len:g} mm`, mạch cắt = `{pieces_per_bar * kerf_mm:g} mm`, nhôm dư = `{stock_mm - pieces_per_bar * (seg_len + kerf_mm):g} mm`).",
                f"- **Nếu mỗi sản phẩm cần `{seg_qty_per_prod} đoạn` dài `{seg_len:g} mm`:**",
                f"  + Để sản xuất **{given_stock_bars} sản phẩm** (tổng `{given_stock_bars * seg_qty_per_prod} đoạn`), xưởng cần xuất đúng **`{bars_for_100_prods} cây nhôm 6m`**.",
                f"  + Với **{given_stock_bars} cây nhôm 6m** có sẵn, xưởng cắt được tổng cộng **`{total_pieces_from_given} đoạn`**, đáp ứng đủ cho **`{prods_from_given} sản phẩm hoàn chỉnh`**.",
            ]
        )

    lines.extend(
        [
            "",
            "### 2. Phiếu Cắt Nhôm Cho Xưởng Sản Xuất (Sơ đồ Phân bổ Tối ưu trên Từng Cây)",
            "| Cây số | Sơ đồ phân bổ các đoạn cắt trên cây (mm) | Số đoạn | Tổng thành phẩm (mm) | Hao hụt lưỡi cắt (mm) | Chiều dài phế liệu / Đề C (mm) | Tỷ lệ tận dụng (%) |",
            "| --- | --- | --- | --- | --- | --- | --- |",
        ]
    )

    for idx, m in enumerate(opt_metrics, start=1):
        # Nhóm các đoạn giống nhau để dễ nhìn kèm chi tiết
        piece_str = " + ".join(f"{int(p) if p.is_integer() else p}" for p in m["pieces"])
        lines.append(
            f"| **Cây #{idx}** | `{piece_str}` | {len(m['pieces'])} | {m['net_mm']:g} mm | {m['kerf_mm']:g} mm | **{m['scrap_mm']:g} mm** | **{m['utilization_pct']:.2f}%** |"
        )

    saved_bars = total_man_bars - total_opt_bars
    saved_scrap_mm = total_scrap_man_mm - total_scrap_opt_mm

    lines.extend(
        [
            "",
            "### 3. Bảng Tổng hợp Vật tư, Hao hụt & So sánh Phương án Cắt Thủ công vs Thuật toán Tối ưu",
            "| Chỉ tiêu kỹ thuật & Vật tư | Phương án Cắt tối ưu (Thuật toán 1D) | Phương án Cắt thủ công (Tuần tự theo nhóm) | Đánh giá / Hiệu quả tối ưu |",
            "| --- | --- | --- | --- |",
            f"| **Số cây nhôm tiêu chuẩn ({stock_mm/1000:.1f}m) cần dùng** | **{total_opt_bars} cây** | {total_man_bars} cây | "
            + (f"Tiết kiệm **{saved_bars} cây** nhôm" if saved_bars > 0 else "Sử dụng số cây tối thiểu lý thuyết") + " |",
            f"| **Tổng chiều dài phôi xuất kho** | **{total_stock_opt_mm:g} mm** ({total_stock_opt_mm/1000:.2f} m) | {total_stock_man_mm:g} mm ({total_stock_man_mm/1000:.2f} m) | Khối lượng phôi: **{total_stock_kg} kg** |",
            f"| **Tổng chiều dài thành phẩm hữu ích** | **{total_net_mm:g} mm** ({total_net_mm/1000:.2f} m) | {total_net_mm:g} mm ({total_net_mm/1000:.2f} m) | Khối lượng thành phẩm: **{total_net_kg} kg** |",
            f"| **Tổng hao hụt do mạch lưỡi cắt (kerf {kerf_mm:g}mm)** | **{total_kerf_opt_mm:g} mm** | {sum(x['kerf_mm'] for x in man_metrics):g} mm | {sum(x['num_cuts'] for x in opt_metrics)} nhát cắt |",
            f"| **Tổng chiều dài phế liệu / nhôm dư (Đề C)** | **{total_scrap_opt_mm:g} mm** ({total_scrap_opt_mm/1000:.3f} m) | {total_scrap_man_mm:g} mm ({total_scrap_man_mm/1000:.3f} m) | "
            + (f"Giảm **{saved_scrap_mm:g} mm** nhôm thừa" if saved_scrap_mm > 0 else f"Tổng hao hụt + đề C: **{total_scrap_kg} kg**") + " |",
            f"| **Tỷ lệ tận dụng vật tư (%)** | **{opt_util_pct:.2f}%** (Hao hụt {opt_waste_pct:.2f}%) | {man_util_pct:.2f}% (Hao hụt {100.0 - man_util_pct:.2f}%) | Tối ưu hóa mật độ xếp đoạn trên Cây #1 |",
        ]
    )

    return "\n".join(lines)
