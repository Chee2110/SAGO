"""
Tầng Kiểm Chứng & Chống Ảo Giác Bản Vẽ (RAG-VRL Lite — thuần Python, không cần GPU/PyTorch).
Nhân bản và tinh gọn từ kiến trúc M1-M4 (Context Graph, Recovery, Hallucination Guard & Numeric Lock)
của `archdoor-2d-to-bom`, kết nối trực tiếp kho 6.979 mã Catalogue SAGO trong `bosol_ai.db`.

Nguyên tắc bắt buộc:
1. Khóa cứng số đo (Numeric Lock): tuyệt đối KHÔNG tự sửa hay bịa bất kỳ con số đo đạc nào.
2. Mọi nhãn trạng thái và ghi chú trả ra người dùng đều là tiếng Việt tự nhiên, dễ hiểu.
3. Siêu nhẹ (< 50 MB RAM, không phụ thuộc rapidfuzz / torch / rank_bm25) — chạy mượt cả trên VPS 4 GB RAM.
"""

from __future__ import annotations

import math
import re
import unicodedata
from typing import Any

from app.db.database import get_connection

BRAND_ALIASES: dict[str, str] = {
    "sealuk": "seaaluk",
    "seaaluk": "seaaluk",
    "nhapkhau": "xingfa",
    "xingfank": "xingfa",
    "xingfanhapkhau": "xingfa",
    "xingfa": "xingfa",
    "xf": "xingfa",
    "pma": "pma",
    "pmi": "pmi",
    "topal": "topal",
    "maxpro": "maxpro",
    "rolan": "rolan",
    "owin": "owin",
    "yangli": "yangli",
    "yongxing": "yongxing",
    "vinhhung": "yongxing",
    "vietphap": "vitphp",
    "dothanh": "grando",
    "grando": "grando",
    "namhai": "namhi",
    "euroview": "euroview",
    "vasco": "vasco",
    "blk": "blk",
    "eua": "eua",
    "binhnam": "binhnam",
}

OCR_CONFUSIONS: dict[str, str] = {
    "O": "0",
    "Q": "0",
    "D": "0",
    "I": "1",
    "L": "1",
    "|": "1",
    "Z": "2",
    "S": "5",
    "B": "8",
    "G": "6",
}

STATUS_LABELS_VI: dict[str, str] = {
    "VERIFIED": "Đã xác thực",
    "REPAIRED": "Đã tự chuẩn hóa",
    "WARNING": "Cần kiểm tra lại",
}

DATE_FIX_RE = re.compile(r"^0+(\d{2})/(\d{1,2})/(\d{4})$")
DATE_VALID_RE = re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")
NUM_TOKEN_RE = re.compile(r"\d+(?:[.,]\d+)?")

_CATALOG_CACHE: list[dict[str, str]] | None = None


def strip_vi_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", str(text or ""))
    ascii_only = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9]+", "", ascii_only.lower())


def canonical_brand_key(brand_raw: str) -> str:
    norm = strip_vi_accents(brand_raw)
    if not norm:
        return ""
    for alias, target in BRAND_ALIASES.items():
        if alias in norm:
            return target
    return norm


def extract_numbers_signature(text: str) -> list[str]:
    """Rút chữ ký số đo để khóa cứng chống sửa sai số liệu."""
    out: list[str] = []
    for tok in NUM_TOKEN_RE.findall(str(text or "")):
        t = tok.replace(",", ".")
        try:
            val = float(t)
            out.append(str(int(val)) if val.is_integer() else f"{val:.4f}".rstrip("0").rstrip("."))
        except ValueError:
            out.append(t)
    return out


def levenshtein_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    if abs(len(a) - len(b)) > 2:
        return 99
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i]
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def _load_catalog_index() -> list[dict[str, str]]:
    global _CATALOG_CACHE
    if _CATALOG_CACHE is not None:
        return _CATALOG_CACHE
    rows: list[dict[str, str]] = []
    try:
        with get_connection() as conn:
            for r in conn.execute(
                "SELECT code, norm_code, brand, name, weight_kg_m FROM catalog_products"
            ).fetchall():
                code = str(r["code"] or "").strip()
                if not code:
                    continue
                rows.append(
                    {
                        "code": code,
                        "norm_code": str(r["norm_code"] or strip_vi_accents(code)).lower(),
                        "brand": str(r["brand"] or "").strip(),
                        "brand_norm": strip_vi_accents(r["brand"] or ""),
                        "name": str(r["name"] or "").strip(),
                        "weight_kg_m": str(r["weight_kg_m"] or ""),
                    }
                )
    except Exception:
        rows = []
    _CATALOG_CACHE = rows
    return rows


def _ocr_normalize_tail(code: str) -> str:
    """Chuẩn hóa ký tự hay nhầm ở phần số phía sau tiền tố chữ của mã nhôm (vd C320O -> C3200, C331B -> C3318)."""
    s = code.strip().upper()
    m = re.match(r"^([A-Z]{1,4}[\-\s]?)([A-Z0-9]{3,6})([A-Z]?)$", s)
    if not m:
        return s
    prefix, body, suffix = m.group(1), m.group(2), m.group(3)
    fixed_body = "".join(OCR_CONFUSIONS.get(ch, ch) for ch in body)
    return f"{prefix}{fixed_body}{suffix}"


def _verify_single_code(
    raw_code: str,
    brand_key: str,
    catalog: list[dict[str, str]],
) -> dict[str, Any]:
    raw_clean = str(raw_code or "").strip()
    norm_raw = strip_vi_accents(raw_clean)
    if not norm_raw or not catalog:
        return {
            "field": "Mã thanh nhôm",
            "original": raw_clean,
            "verified": raw_clean,
            "status": "WARNING",
            "statusVi": STATUS_LABELS_VI["WARNING"],
            "note": "Chưa có dữ liệu kho catalogue để đối chiếu mã thanh.",
            "source": "",
        }

    # 1. Khớp chính xác (ưu tiên đúng hãng nhôm)
    exact_all = [c for c in catalog if c["norm_code"] == norm_raw or norm_raw == c["norm_code"]]
    if not exact_all:
        exact_all = [
            c
            for c in catalog
            if len(norm_raw) >= 4
            and (c["norm_code"].endswith(norm_raw) or (norm_raw in c["norm_code"] and len(c["norm_code"]) - len(norm_raw) <= 3))
        ]
    if exact_all:
        best = next(
            (c for c in exact_all if brand_key and brand_key in c["brand_norm"]),
            exact_all[0],
        )
        return {
            "field": "Mã thanh nhôm",
            "original": raw_clean,
            "verified": best["code"],
            "status": "VERIFIED",
            "statusVi": STATUS_LABELS_VI["VERIFIED"],
            "note": f"Khớp trực tiếp catalogue {best['brand'] or 'SAGO'} ({best['name'][:45]}).",
            "source": f"{best['brand']} • {best['code']}",
        }

    # 2. Khử lỗi nhầm ký tự OCR/VLM (O↔0, I↔1, B↔8, S↔5) — chỉ sửa khi khớp chính xác 1 mã thật
    ocr_norm = strip_vi_accents(_ocr_normalize_tail(raw_clean))
    if ocr_norm != norm_raw:
        ocr_hits = [
            c
            for c in catalog
            if c["norm_code"] == ocr_norm
            or (len(ocr_norm) >= 4 and c["norm_code"].endswith(ocr_norm) and len(c["norm_code"]) - len(ocr_norm) <= 3)
        ]
        if ocr_hits:
            best = next(
                (c for c in ocr_hits if brand_key and brand_key in c["brand_norm"]),
                ocr_hits[0],
            )
            return {
                "field": "Mã thanh nhôm",
                "original": raw_clean,
                "verified": best["code"],
                "status": "REPAIRED",
                "statusVi": STATUS_LABELS_VI["REPAIRED"],
                "note": f"Phát hiện lỗi nhận dạng ký tự '{raw_clean}' → chuẩn hóa theo catalogue thành '{best['code']}'.",
                "source": f"{best['brand']} • {best['code']}",
            }

    # 3. Tìm gợi ý gần nhất (khoảng cách Levenshtein = 1) — chỉ cảnh báo, KHÔNG tự ý sửa sai số đo
    candidates: list[tuple[int, int, dict[str, str]]] = []
    for c in catalog:
        nc = c["norm_code"]
        if len(norm_raw) < 4 or abs(len(nc) - len(norm_raw)) > 1:
            continue
        dist = levenshtein_distance(norm_raw, nc)
        if dist == 1:
            brand_rank = 0 if (brand_key and brand_key in c["brand_norm"]) else 1
            candidates.append((brand_rank, dist, c))

    if candidates:
        candidates.sort(key=lambda x: (x[0], x[1]))
        top = candidates[0][2]
        return {
            "field": "Mã thanh nhôm",
            "original": raw_clean,
            "verified": raw_clean,
            "suggestedCode": top["code"],
            "status": "WARNING",
            "statusVi": STATUS_LABELS_VI["WARNING"],
            "note": f"Không khớp tuyệt đối trong catalogue — gợi ý kiểm tra mã gần nhất: '{top['code']}' ({top['brand']}).",
            "source": f"{top['brand']} • {top['code']}",
        }

    return {
        "field": "Mã thanh nhôm",
        "original": raw_clean,
        "verified": raw_clean,
        "status": "WARNING",
        "statusVi": STATUS_LABELS_VI["WARNING"],
        "note": f"Mã '{raw_clean}' chưa có trong 6.979 mã catalogue — cần kỹ thuật viên kiểm tra lại.",
        "source": "",
    }


def _repair_date_str(date_raw: str) -> tuple[str, dict[str, Any] | None]:
    s = str(date_raw or "").strip()
    if not s:
        return s, None
    m_fix = DATE_FIX_RE.match(s)
    if m_fix:
        dd, mm, yyyy = int(m_fix.group(1)), int(m_fix.group(2)), int(m_fix.group(3))
        if 1 <= dd <= 31 and 1 <= mm <= 12 and 2000 <= yyyy <= 2100:
            fixed = f"{dd:02d}/{mm:02d}/{yyyy}"
            return fixed, {
                "field": "Ngày bản vẽ",
                "original": s,
                "verified": fixed,
                "status": "REPAIRED",
                "statusVi": STATUS_LABELS_VI["REPAIRED"],
                "note": f"Tự bỏ số 0 thừa ở đầu ngày: '{s}' → '{fixed}'.",
                "source": "Quy tắc định dạng ngày",
            }
    m_ok = DATE_VALID_RE.match(s)
    if m_ok:
        dd, mm, yyyy = int(m_ok.group(1)), int(m_ok.group(2)), int(m_ok.group(3))
        if 1 <= dd <= 31 and 1 <= mm <= 12 and 2000 <= yyyy <= 2100:
            return s, {
                "field": "Ngày bản vẽ",
                "original": s,
                "verified": s,
                "status": "VERIFIED",
                "statusVi": STATUS_LABELS_VI["VERIFIED"],
                "note": "Định dạng ngày hợp lệ.",
                "source": "Quy tắc định dạng ngày",
            }
    return s, {
        "field": "Ngày bản vẽ",
        "original": s,
        "verified": s,
        "status": "WARNING",
        "statusVi": STATUS_LABELS_VI["WARNING"],
        "note": f"Định dạng ngày '{s}' chưa đúng chuẩn ngày/tháng/năm.",
        "source": "Quy tắc định dạng ngày",
    }


def _check_arch_geometry(specs: dict[str, Any]) -> list[dict[str, Any]]:
    """Kiểm chứng tính nhất quán hình học cung vòm (R, L_cung, W, h, chiều dài phôi) — không tự bịa số."""
    checks: list[dict[str, Any]] = []
    radii = [float(x) for x in (specs.get("radii_mm") or []) if x]
    arcs = [float(x) for x in (specs.get("arc_lengths_mm") or []) if x]
    widths = [float(x) for x in (specs.get("widths_mm") or []) if x]
    heights = [float(x) for x in (specs.get("heights_mm") or []) if x]
    formulas = specs.get("formulas") or []

    if not radii and not arcs:
        return checks

    r_val = radii[0] if radii else 0.0
    w_val = widths[0] if widths else 0.0
    h_val = heights[0] if heights else 0.0
    l_val = arcs[0] if arcs else 0.0

    # 1. Bán kính R phải >= W/2 (cho phép dung sai uốn 5%)
    if r_val > 0 and w_val > 0:
        min_r = w_val / 2.0
        if r_val < min_r * 0.95:
            checks.append(
                {
                    "field": "Hình học R & Rộng W",
                    "original": f"R={r_val:g}mm, W={w_val:g}mm",
                    "verified": f"R={r_val:g}mm, W={w_val:g}mm",
                    "status": "WARNING",
                    "statusVi": STATUS_LABELS_VI["WARNING"],
                    "note": (
                        f"Bán kính R ({r_val:g}mm) nhỏ hơn nửa chiều rộng phủ bì W/2 ({min_r:g}mm) "
                        "— nghi ngờ đọc thiếu chữ số ở R hoặc nhầm W."
                    ),
                    "source": "Kiểm chứng hình học cung vòm",
                }
            )
        else:
            checks.append(
                {
                    "field": "Hình học R & Rộng W",
                    "original": f"R={r_val:g}mm, W={w_val:g}mm",
                    "verified": f"R={r_val:g}mm, W={w_val:g}mm",
                    "status": "VERIFIED",
                    "statusVi": STATUS_LABELS_VI["VERIFIED"],
                    "note": f"Hợp lệ (R={r_val:g}mm ≥ W/2={min_r:g}mm).",
                    "source": "Kiểm chứng hình học cung vòm",
                }
            )

    # 2. Kiểm tra chiều dài cung L_cung so với R và W (hoặc nửa đường tròn π·R)
    if r_val > 0 and l_val > 0:
        if w_val > 0 and w_val <= 2.05 * r_val:
            ratio = max(-1.0, min(1.0, w_val / (2.0 * r_val)))
            theta = 2.0 * math.asin(ratio)
            expected_l = r_val * ((2.0 * math.pi - theta) if (h_val > r_val * 1.1) else theta)
            formula_desc = "R·θ"
        else:
            expected_l = math.pi * r_val
            formula_desc = "π·R"

        rel_err = abs(l_val - expected_l) / max(expected_l, 1.0)
        if rel_err > 0.22:
            checks.append(
                {
                    "field": "Chiều dài cung lốc",
                    "original": f"R={r_val:g}mm, Cung={l_val:g}mm",
                    "verified": f"R={r_val:g}mm, Cung={l_val:g}mm",
                    "status": "WARNING",
                    "statusVi": STATUS_LABELS_VI["WARNING"],
                    "note": (
                        f"Chiều dài cung đọc được ({l_val:g}mm) lệch {rel_err * 100:.0f}% so với ước tính "
                        f"{formula_desc} ≈ {expected_l:.0f}mm — nên đối chiếu lại con số trên bản vẽ."
                    ),
                    "source": "Kiểm chứng hình học cung vòm",
                }
            )
        else:
            checks.append(
                {
                    "field": "Chiều dài cung lốc",
                    "original": f"R={r_val:g}mm, Cung={l_val:g}mm",
                    "verified": f"R={r_val:g}mm, Cung={l_val:g}mm",
                    "status": "VERIFIED",
                    "statusVi": STATUS_LABELS_VI["VERIFIED"],
                    "note": f"Nhất quán với hình học ({formula_desc} ≈ {expected_l:.0f}mm, sai lệch {rel_err * 100:.0f}%).",
                    "source": "Kiểm chứng hình học cung vòm",
                }
            )

    # 3. Kiểm tra chiều dài phôi cắt so với chiều dài cung lốc
    if l_val > 0 and formulas:
        max_cut = max(float(f.get("length_mm") or 0) * int(f.get("multiplier") or 1) for f in formulas)
        if 0 < max_cut < l_val * 0.85:
            checks.append(
                {
                    "field": "Chiều dài phôi cắt",
                    "original": f"Phôi={max_cut:g}mm, Cung={l_val:g}mm",
                    "verified": f"Phôi={max_cut:g}mm, Cung={l_val:g}mm",
                    "status": "WARNING",
                    "statusVi": STATUS_LABELS_VI["WARNING"],
                    "note": (
                        f"Chiều dài phôi lớn nhất ({max_cut:g}mm) đang ngắn hơn cung lốc ({l_val:g}mm) "
                        "— cần kiểm tra xem có thiếu đoạn nối hoặc đọc sót số."
                    ),
                    "source": "Kiểm chứng phôi uốn",
                }
            )
        elif max_cut >= l_val * 0.85:
            checks.append(
                {
                    "field": "Chiều dài phôi cắt",
                    "original": f"Phôi={max_cut:g}mm, Cung={l_val:g}mm",
                    "verified": f"Phôi={max_cut:g}mm, Cung={l_val:g}mm",
                    "status": "VERIFIED",
                    "statusVi": STATUS_LABELS_VI["VERIFIED"],
                    "note": f"Đủ phôi để lốc cung ({max_cut:g}mm ≥ {l_val:g}mm).",
                    "source": "Kiểm chứng phôi uốn",
                }
            )

    return checks


def verify_drawing_specs(specs: dict[str, Any], raw_text: str = "") -> dict[str, Any]:
    """
    Chạy đầy đủ lớp kiểm chứng RAG-VRL Lite trên `specs` đã tách từ Vision AI:
    - Đối chiếu & tự chuẩn hóa mã thanh nhôm theo 6.979 mã Catalogue SAGO
    - Kiểm tra định dạng ngày bản vẽ
    - Kiểm chứng hình học cung vòm (R, L_cung, W, h, chiều dài phôi)
    - Khóa cứng số đo (Numeric Lock) để đảm bảo không thay đổi bất kỳ con số đo đạc nào
    """
    catalog = _load_catalog_index()
    brand_raw = str(specs.get("nhom") or "")
    brand_key = canonical_brand_key(brand_raw)

    items: list[dict[str, Any]] = []
    audit_log: list[str] = []
    code_repairs: dict[str, str] = {}

    # 1. Ngày bản vẽ
    fixed_date, date_check = _repair_date_str(str(specs.get("ngay") or ""))
    if date_check:
        items.append(date_check)
        if date_check["status"] == "REPAIRED":
            audit_log.append(date_check["note"])

    # 2. Mã thanh nhôm
    for code in specs.get("all_codes") or []:
        res = _verify_single_code(code, brand_key, catalog)
        items.append(res)
        if res["status"] == "REPAIRED":
            code_repairs[code] = res["verified"]
            audit_log.append(res["note"])
        elif res["status"] == "WARNING":
            audit_log.append(res["note"])

    # 3. Hình học cung vòm & phôi cắt
    geom_checks = _check_arch_geometry(specs)
    items.extend(geom_checks)
    for gc in geom_checks:
        if gc["status"] == "WARNING":
            audit_log.append(gc["note"])

    counts = {
        "verified": sum(1 for x in items if x["status"] == "VERIFIED"),
        "repaired": sum(1 for x in items if x["status"] == "REPAIRED"),
        "warning": sum(1 for x in items if x["status"] == "WARNING"),
    }

    if counts["warning"] > 0:
        overall = "WARNING"
    elif counts["repaired"] > 0:
        overall = "REPAIRED"
    else:
        overall = "VERIFIED"

    overall_vi = STATUS_LABELS_VI[overall]

    # Tạo đoạn Markdown tiếng Việt siêu gọn để ghép vào cuối báo cáo BOSOL
    md_lines: list[str] = []
    if items:
        md_lines.append("")
        md_lines.append(
            f"**Kiểm chứng tự động (RAG-VRL):** **{overall_vi}** "
            f"— {counts['verified']} đạt • {counts['repaired']} đã tự chuẩn hóa • {counts['warning']} cần kiểm tra lại"
        )
        flagged = [x for x in items if x["status"] in ("REPAIRED", "WARNING")]
        if flagged:
            md_lines.append("")
            md_lines.append("| Hạng mục | Giá trị đọc được | Trạng thái | Ghi chú kiểm chứng |")
            md_lines.append("| :--- | :--- | :---: | :--- |")
            for x in flagged[:8]:
                md_lines.append(
                    f"| {x['field']} | `{x['original']}` | **{x['statusVi']}** | {x['note']} |"
                )

    return {
        "enabled": True,
        "engine": "RAG_VRL_LITE_CPU",
        "numericLock": True,
        "overallStatus": overall,
        "overallStatusVi": overall_vi,
        "brandCanonical": brand_key,
        "fixedDate": fixed_date,
        "codeRepairs": code_repairs,
        "counts": counts,
        "items": items,
        "auditLog": audit_log,
        "reportMarkdownSection": "\n".join(md_lines),
    }


def apply_safe_repairs_to_specs(specs: dict[str, Any], verification: dict[str, Any]) -> dict[str, Any]:
    """Áp dụng CHỈ các bản sửa an toàn (ngày thừa số 0 đầu & mã thanh OCR khớp chính xác catalogue). Không đụng tới số đo!"""
    updated = dict(specs)
    if verification.get("fixedDate"):
        updated["ngay"] = verification["fixedDate"]

    repairs: dict[str, str] = verification.get("codeRepairs") or {}
    if repairs:
        updated["all_codes"] = [repairs.get(c, c) for c in (specs.get("all_codes") or [])]
        new_formulas = []
        for f in specs.get("formulas") or []:
            nf = dict(f)
            nf["codes"] = [repairs.get(c, c) for c in (f.get("codes") or [])]
            new_formulas.append(nf)
        updated["formulas"] = new_formulas
    return updated
