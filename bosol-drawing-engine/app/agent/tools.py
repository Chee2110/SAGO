"""
Bộ công cụ (Tools) cho AI Agent (Giai đoạn 6 & Nâng cấp Tính Khối Lượng / Dự Toán Nhôm):
1. search_knowledge_base: Tìm kiếm thông tin trong Catalog, PDF, Word, Excel đã nạp.
2. list_available_documents: Liệt kê các tài liệu hiện có trong hệ thống.
3. calculate_expression: Tính toán biểu thức toán học chính xác 100% bằng Python.
4. calculate_aluminum_order_from_context: Tự động rút trích Tỉ trọng (kg/m) của mã nhôm từ Catalogue
   và tính Khối lượng (kg) = Số cây x Chiều dài (m) x Tỉ trọng (kg/m) cùng Thành tiền (VNĐ).
"""

import ast
import operator
import re
from typing import Any
from app.db.database import list_documents, get_connection
from app.rag.rag_pipeline import retrieve_hybrid_context
from app.rag.technical_matcher import normalize_code_strict, sync_structured_catalog_db

SAFE_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.Mod: operator.mod,
    ast.USub: operator.neg,
}


def _eval_math_node(node: ast.AST) -> float:
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return float(node.value)
    if isinstance(node, ast.BinOp) and type(node.op) in SAFE_OPERATORS:
        return SAFE_OPERATORS[type(node.op)](
            _eval_math_node(node.left), _eval_math_node(node.right)
        )
    if isinstance(node, ast.UnaryOp) and type(node.op) in SAFE_OPERATORS:
        return SAFE_OPERATORS[type(node.op)](_eval_math_node(node.operand))
    raise ValueError("Biểu thức không hợp lệ")


def calculate_expression(expression: str) -> str:
    """Tính toán biểu thức số học an toàn bằng Python (không dùng eval thô)."""
    try:
        tree = ast.parse(expression.strip(), mode="eval")
        result = _eval_math_node(tree.body)
        return f"Kết quả tính toán '{expression}' = {round(result, 4)}"
    except Exception as e:
        return f"Không thể tính biểu thức '{expression}': {e}"


def calculate_aluminum_order_from_context(user_query: str, rag_context: str) -> str:
    """
    Khi người dùng hỏi tính khối lượng (kg) hoặc báo giá/thành tiền theo số cây / số mét của mã nhôm,
    tự động lấy cột Tỉ trọng (kg/m) từ ngữ cảnh Catalogue để tính chính xác bằng Python.
    """
    if not rag_context or not user_query:
        return ""

    q_lower = user_query.lower()
    has_bar_qty = bool(re.search(r"\b\d+(?:[.,]\d+)?\s*(?:cây|thanh(?!\s*toán))\b", q_lower))
    calc_triggers = (
        "tính khối lượng",
        "tính trọng lượng",
        "khối lượng",
        "nặng bao nhiêu",
        "bao nhiêu kg",
        "bao nhiêu ký",
        "dự toán",
    )
    if not has_bar_qty and not any(t in q_lower for t in calc_triggers):
        return ""

    # 1. Bóc tách Số lượng cây/thanh (mặc định = 1 nếu chỉ hỏi 1 cây hoặc theo mét)
    qty_match = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:cây|thanh(?!\s*toán)|bộ)\b", q_lower)
    bars_qty = float(qty_match.group(1).replace(",", ".")) if qty_match else 1.0

    # 2. Bóc tách Chiều dài mỗi cây (m) (ví dụ: 'dài 6m', '5.8m', '6 mét'; mặc định 6.0m nếu có số cây)
    len_match = re.search(
        r"(?:dài\s*)?(\d+(?:[.,]\d+)?)\s*(?:m|mét|met)\b(?!\s*2)",
        q_lower,
    )
    if len_match:
        bar_len_m = float(len_match.group(1).replace(",", "."))
        len_note = f"{bar_len_m}m"
    else:
        bar_len_m = 6.0
        len_note = "6.0m (tiêu chuẩn)"

    # 3. Bóc tách Đơn giá (VNĐ/kg) nếu người dùng nhập kèm (ví dụ: 'đơn giá 95.000', '95000đ/kg', '95k/kg')
    unit_price = 0.0
    price_k_match = re.search(r"(\d+(?:[.,]\d+)?)\s*k\s*(?:/\s*kg)?\b", q_lower)
    price_vnd_match = re.search(
        r"(?:giá\s*)?(\d{2,3}(?:[.,]\d{3})+|\d{5,7})\s*(?:đ|vnđ|vnd|đồng)?",
        q_lower,
    )
    if price_k_match:
        unit_price = float(price_k_match.group(1).replace(",", ".")) * 1000.0
    elif price_vnd_match:
        raw_p = re.sub(r"[.,]", "", price_vnd_match.group(1))
        unit_price = float(raw_p)

    # 4. Tìm các dòng sản phẩm trong bảng cấu trúc `catalog_products` và `rag_context`
    sync_structured_catalog_db(force=False)
    rows_found: list[dict[str, Any]] = []
    seen_codes: set[str] = set()
    q_norm = re.sub(r"\s*-\s*", "-", q_lower)

    # Tìm trực tiếp từ bảng `catalog_products` theo các mã xuất hiện trong câu hỏi
    cand_tokens = re.findall(r"\b\d{2,3}\s+[0-9]{3,4}[a-z0-9]*\b|[a-z0-9]+(?:\s*[-_.]\s*[a-z0-9.]+)+|\b[a-z0-9]{4,12}\b", q_lower)
    for tok in cand_tokens:
        if not any(ch.isdigit() for ch in tok):
            continue
        nc = normalize_code_strict(tok)
        if len(nc) < 3 or (nc.isdigit() and len(nc) <= 3):
            continue
        with get_connection() as conn:
            db_rows = conn.execute(
                "SELECT * FROM catalog_products WHERE norm_code = ? AND weight_kg_m > 0 LIMIT 3",
                (nc,),
            ).fetchall()
            for dr in db_rows:
                key = f"{dr['code']}|{dr['brand']}"
                if key not in seen_codes:
                    seen_codes.add(key)
                    rows_found.append(
                        {
                            "code": dr["code"],
                            "brand": dr["brand"],
                            "name": dr["name"],
                            "weight": float(dr["weight_kg_m"]),
                            "direct": True,
                        }
                    )

    for line in rag_context.split("\n"):
        line_s = line.strip()
        if (
            not line_s.startswith("|")
            or "---" in line_s
            or "Mã hàng hóa" in line_s
            or "/static/catalog_images/xlsx_" not in line_s
        ):
            continue
        cells = [c.strip() for c in line_s.strip("|").split("|")]
        if len(cells) < 8:
            continue
        code = cells[2]
        brand = cells[3]
        name = cells[4]
        weight_str = cells[7].replace(",", ".")
        w_nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", weight_str)]
        if not w_nums or not code:
            continue
        weight_val = w_nums[0]
        code_norm = re.sub(r"\s*-\s*", "-", code.lower())
        is_direct_match = code.lower() in q_lower or code_norm in q_norm
        key = f"{code}|{brand}"
        if key in seen_codes:
            continue
        seen_codes.add(key)
        rows_found.append(
            {
                "code": code,
                "brand": brand,
                "name": name,
                "weight": weight_val,
                "direct": is_direct_match,
            }
        )

    if not rows_found:
        return ""

    direct_rows = [r for r in rows_found if r["direct"]]
    target_rows = direct_rows if direct_rows else rows_found[:3]

    lines = [
        "[CÔNG CỤ TÍNH KHỐI LƯỢNG & DỰ TOÁN BOM VẬT TƯ NHÔM TỰ ĐỘNG BẰNG PYTHON]:",
        f"- Thông số chung: Chiều dài cây = {len_note}"
        + (f" | Đơn giá = {unit_price:,.0f} VNĐ/kg" if unit_price > 0 else ""),
        "| Mã hàng hóa | Thương hiệu | Tên thanh nhôm | Tỉ trọng (kg/m) | Số cây | Dài (m) | Tổng mét dài (m) | Tổng khối lượng (kg) |"
        + (" Thành tiền (VNĐ) |" if unit_price > 0 else ""),
        "| --- | --- | --- | --- | --- | --- | --- | --- |"
        + (" --- |" if unit_price > 0 else ""),
    ]

    grand_bars = 0.0
    grand_m = 0.0
    grand_kg = 0.0
    grand_cost = 0

    for r in target_rows:
        # Kiểm tra xem ngay trước mã hàng này có số lượng cây riêng không (ví dụ: '30 cây 65 701A và 20 cây R60-01')
        code_esc = re.escape(r["code"].lower())
        specific_qty_m = re.search(
            rf"(\d+(?:[.,]\d+)?)\s*(?:cây|thanh|bộ)\s*(?:nhôm\s*)?(?:mã\s*)?{code_esc}",
            q_lower,
        )
        item_qty = (
            float(specific_qty_m.group(1).replace(",", "."))
            if specific_qty_m
            else bars_qty
        )

        total_m = round(item_qty * bar_len_m, 2)
        total_kg = round(total_m * r["weight"], 2)
        grand_bars += item_qty
        grand_m += total_m
        grand_kg += total_kg

        row_str = (
            f"| **{r['code']}** | {r['brand']} | {r['name']} | {r['weight']} | "
            f"{item_qty:g} | {bar_len_m:g} | {total_m:g} | **{total_kg} kg** |"
        )
        if unit_price > 0:
            cost = round(total_kg * unit_price)
            grand_cost += cost
            row_str += f" **{cost:,.0f} VNĐ** |"
        lines.append(row_str)

    if len(target_rows) > 1:
        sum_row = (
            f"| **TỔNG CỘNG BOM** | — | {len(target_rows)} mã vật tư | — | "
            f"**{grand_bars:g}** | — | **{round(grand_m, 2):g}** | **{round(grand_kg, 2)} kg** |"
        )
        if unit_price > 0:
            sum_row += f" **{grand_cost:,.0f} VNĐ** |"
        lines.append(sum_row)

    return "\n".join(lines)


def search_knowledge_base(query: str, top_k: int = 4) -> dict[str, Any]:
    """Tra cứu tài liệu nội bộ / Catalog bằng Hybrid Search + Reranker."""
    context_str, citations = retrieve_hybrid_context(query, top_k=top_k)
    return {
        "context": context_str,
        "citations": citations,
    }


def list_available_documents() -> list[dict[str, Any]]:
    """Trả về danh sách các file tài liệu đã được nạp vào hệ thống."""
    return list_documents()


OLLAMA_TOOLS_SCHEMA = [
    {
        "type": "function",
        "function": {
            "name": "search_knowledge_base",
            "description": "Tìm kiếm thông tin kỹ thuật, mã hàng, báo giá trong các file Catalog, PDF, Word, Excel đã nạp.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Từ khóa hoặc câu hỏi cần tra cứu trong tài liệu.",
                    }
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "calculate_expression",
            "description": "Tính toán chính xác biểu thức toán học (nhân, chia, cộng, trừ khối lượng, diện tích, giá tiền).",
            "parameters": {
                "type": "object",
                "properties": {
                    "expression": {
                        "type": "string",
                        "description": "Biểu thức số học cần tính, ví dụ: '(1250 * 4) * 1.08'",
                    }
                },
                "required": ["expression"],
            },
        },
    },
]
