"""
Module Nhận diện Ảnh Mặt Cắt Nhôm (Visual Profile Matcher).
Tự động chuẩn hóa nền trắng, cắt sát khung bao nét vẽ (Bounding Box Auto-Crop),
trích xuất vector mật độ hình học 16x16 (256 chiều) + tỷ lệ khung hình (Aspect Ratio)
để đối chiếu trực tiếp ảnh mặt cắt người dùng gửi lên với hơn 5.000 mặt cắt trong 25 bộ Catalogue.
"""

import hashlib
import io
import json
import re
from pathlib import Path
from typing import Any
import numpy as np
from PIL import Image
from app.config import settings, BASE_DIR

SIGNATURE_CACHE_PATH = settings.CHROMA_DB_PATH / "visual_signatures.json"
STATIC_DIR = BASE_DIR / "app" / "static"

_cached_signatures: list[dict[str, Any]] = []
_cached_matrix: np.ndarray | None = None
_cached_aspects: np.ndarray | None = None
_last_index_mtime: float = 0.0


def compute_visual_features(image_path_or_bytes: str | Path | bytes) -> dict[str, Any] | None:
    """
    Trích xuất đặc trưng hình học của ảnh mặt cắt:
    1. Chuyển ảnh về nền trắng chuẩn, lấy kênh độ đậm nét vẽ (ink = 255 - gray).
    2. Tự động cắt bỏ viền trắng thừa xung quanh mặt cắt (Tight Bounding Box Crop).
    3. Đưa về lưới 16x16 (256 chiều) chuẩn hóa L2 + tỷ lệ Rộng/Cao (aspect ratio).
    """
    try:
        if isinstance(image_path_or_bytes, (str, Path)):
            raw_bytes = Path(image_path_or_bytes).read_bytes()
        else:
            raw_bytes = image_path_or_bytes

        md5_hash = hashlib.md5(raw_bytes).hexdigest()
        img = Image.open(io.BytesIO(raw_bytes))

        # Xử lý kênh Alpha trong suốt (nếu có) thành nền trắng
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            rgba = img.convert("RGBA")
            white_bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
            img = Image.alpha_composite(white_bg, rgba).convert("L")
        else:
            img = img.convert("L")

        arr = np.asarray(img, dtype=np.float32)
        # Nếu ảnh nền tối (chữ/nét trắng trên nền đen CAD), đảo ngược lại để nét luôn dương
        border_pixels = np.concatenate([arr[0, :], arr[-1, :], arr[:, 0], arr[:, -1]])
        if float(np.median(border_pixels)) < 110.0:
            ink = arr
        else:
            ink = 255.0 - arr

        # Lọc nhiễu nền nhẹ
        mask = ink > 28.0
        if np.any(mask):
            ys, xs = np.where(mask)
            y0, y1 = int(ys.min()), int(ys.max()) + 1
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            cropped = ink[y0:y1, x0:x1]
        else:
            cropped = ink

        h, w = cropped.shape
        if h == 0 or w == 0:
            return None

        aspect = round(float(w) / float(max(h, 1)), 4)

        # Đưa vùng mặt cắt đã cắt sát về lưới 16x16
        crop_pil = Image.fromarray(np.clip(cropped, 0, 255).astype(np.uint8))
        grid_pil = crop_pil.resize((16, 16), Image.Resampling.BILINEAR)
        vec = np.asarray(grid_pil, dtype=np.float32).flatten()
        norm = float(np.linalg.norm(vec))
        if norm > 0:
            vec = vec / norm

        return {
            "md5": md5_hash,
            "aspect": aspect,
            "vec": [round(float(x), 4) for x in vec],
        }
    except Exception:
        return None


def _extract_catalog_rows_from_vector_index() -> list[dict[str, Any]]:
    """Quét vector_index.json để lấy danh sách toàn bộ các dòng hàng hóa có gắn ảnh mặt cắt."""
    vec_file = settings.CHROMA_DB_PATH / "vector_index.json"
    if not vec_file.exists():
        return []

    items = json.loads(vec_file.read_text(encoding="utf-8"))
    seen_keys: set[str] = set()
    rows_meta: list[dict[str, Any]] = []

    for chunk in items:
        fname = chunk.get("filename", "")
        page = chunk.get("page", 1)
        text = chunk.get("text", "")
        if "/static/catalog_images/xlsx_" not in text:
            continue

        for line in text.split("\n"):
            line_s = line.strip()
            if not line_s.startswith("|") or "/static/catalog_images/xlsx_" not in line_s:
                continue

            img_match = re.search(r"!\[([^\]]*)\]\((/static/catalog_images/[^\s\)]+)\)", line_s)
            if not img_match:
                continue

            img_url = img_match.group(2)
            cells = [c.strip() for c in line_s.strip("|").split("|")]
            code = cells[2] if len(cells) > 2 else ""
            brand = cells[3] if len(cells) > 3 else ""
            name = cells[4] if len(cells) > 4 else ""
            color = cells[5] if len(cells) > 5 else ""
            dims = cells[6] if len(cells) > 6 else ""
            weight = cells[7] if len(cells) > 7 else ""

            # Khử trùng lặp nếu 2 file Excel giống nhau (ví dụ CATALO ROLAN và CATALOG ROLAN)
            dedup_key = f"{code.lower()}|{brand.lower()}|{name.lower()}|{weight.lower()}"
            if dedup_key in seen_keys:
                continue
            seen_keys.add(dedup_key)

            rows_meta.append(
                {
                    "img_url": img_url,
                    "code": code,
                    "brand": brand,
                    "name": name,
                    "color": color,
                    "dimensions": dims,
                    "weight": weight,
                    "filename": fname,
                    "page": page,
                    "doc_id": chunk.get("doc_id", ""),
                    "row_md": line_s,
                }
            )
    return rows_meta


def build_or_load_visual_signatures(force_rebuild: bool = False) -> list[dict[str, Any]]:
    """Xây dựng hoặc nạp bộ chữ ký hình ảnh của toàn bộ mặt cắt trong kho Catalogue."""
    global _cached_signatures, _cached_matrix, _cached_aspects, _last_index_mtime

    vec_file = settings.CHROMA_DB_PATH / "vector_index.json"
    vec_mtime = vec_file.stat().st_mtime if vec_file.exists() else 0.0

    if (
        not force_rebuild
        and _cached_signatures
        and _cached_matrix is not None
        and vec_mtime <= _last_index_mtime
    ):
        return _cached_signatures

    if (
        not force_rebuild
        and SIGNATURE_CACHE_PATH.exists()
        and SIGNATURE_CACHE_PATH.stat().st_mtime >= vec_mtime
    ):
        try:
            _cached_signatures = json.loads(SIGNATURE_CACHE_PATH.read_text(encoding="utf-8"))
            if _cached_signatures:
                _cached_matrix = np.array(
                    [s["vec"] for s in _cached_signatures], dtype=np.float32
                )
                _cached_aspects = np.array(
                    [s.get("aspect", 1.0) for s in _cached_signatures], dtype=np.float32
                )
                _last_index_mtime = vec_mtime
                return _cached_signatures
        except Exception:
            pass

    rows_meta = _extract_catalog_rows_from_vector_index()
    signatures: list[dict[str, Any]] = []

    for meta in rows_meta:
        rel_path = meta["img_url"].replace("/static/", "", 1)
        disk_path = STATIC_DIR / rel_path
        if not disk_path.exists():
            continue
        feat = compute_visual_features(disk_path)
        if not feat:
            continue
        signatures.append({**meta, **feat})

    SIGNATURE_CACHE_PATH.write_text(
        json.dumps(signatures, ensure_ascii=False), encoding="utf-8"
    )
    _cached_signatures = signatures
    if signatures:
        _cached_matrix = np.array([s["vec"] for s in signatures], dtype=np.float32)
        _cached_aspects = np.array(
            [s.get("aspect", 1.0) for s in signatures], dtype=np.float32
        )
    _last_index_mtime = vec_mtime
    return signatures


def match_profile_by_image(
    image_path_or_bytes: str | Path | bytes, top_k: int = 4
) -> list[dict[str, Any]]:
    """
    So khớp ảnh mặt cắt người dùng gửi lên với toàn bộ mặt cắt trong 25 Catalogue.
    Trả về danh sách Top-K mã hàng hóa giống nhất kèm độ tương đồng (%).
    """
    sigs = build_or_load_visual_signatures()
    if not sigs or _cached_matrix is None or _cached_aspects is None:
        return []

    query_feat = compute_visual_features(image_path_or_bytes)
    if not query_feat:
        return []

    q_md5 = query_feat["md5"]
    q_vec = np.array(query_feat["vec"], dtype=np.float32)
    q_aspect = float(query_feat["aspect"])

    # 1. Tính Cosine Similarity trên lưới mật độ 16x16
    cos_sims = np.dot(_cached_matrix, q_vec)

    # 2. Tính độ tương đồng tỷ lệ khung hình (Aspect Ratio Similarity)
    aspect_ratios = np.minimum(q_aspect, _cached_aspects) / np.maximum(
        np.maximum(q_aspect, _cached_aspects), 1e-4
    )

    # 3. Điểm tổng hợp (85% hình học lưới + 15% tỷ lệ khung hình)
    combined_scores = (cos_sims * 0.85) + (aspect_ratios * 0.15)

    # Thưởng tuyệt đối (1.0) nếu trùng khớp chính xác MD5 byte ảnh
    for idx, s in enumerate(sigs):
        if s.get("md5") == q_md5:
            combined_scores[idx] = 1.0

    top_indices = np.argsort(combined_scores)[::-1][:top_k]
    results: list[dict[str, Any]] = []
    for idx in top_indices:
        score = float(combined_scores[int(idx)])
        if score < 0.55:
            continue
        item = dict(sigs[int(idx)])
        item.pop("vec", None)
        item["similarity"] = round(score * 100, 1)
        results.append(item)

    return results


def format_visual_matches_context(matches: list[dict[str, Any]]) -> str:
    """Định dạng kết quả nhận diện mặt cắt thành bảng Markdown chuẩn đưa vào ngữ cảnh AI."""
    if not matches:
        return ""

    lines = [
        "[KẾT QUẢ ĐỐI CHIẾU ẢNH MẶT CẮT TRỰC TIẾP TRONG 25 BỘ CATALOGUE NHÔM]:",
        "Hệ thống thị giác đã quét kho 5.065 ảnh mặt cắt và tìm thấy các mã hàng khớp nhất với hình ảnh đính kèm:",
        "| Độ khớp | Hình ảnh mặt cắt gốc | Mã hàng hóa | Thương hiệu | Tên hàng hóa | Màu sắc | Kích thước (mm) | Tỉ trọng (kg/m) | Nguồn Catalogue |",
        "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for m in matches:
        img_md = f"![Mặt cắt {m['code']}]({m['img_url']})"
        src = f"{m['filename']} (Trang {m['page']})"
        lines.append(
            f"| {m['similarity']}% | {img_md} | **{m['code']}** | {m['brand']} | {m['name']} | {m['color']} | {m['dimensions']} | {m['weight']} | {src} |"
        )
    return "\n".join(lines)

