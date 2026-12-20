"""
Bộ đọc tài liệu đa định dạng (Document Loader - Giai đoạn 4 & 5).
Hỗ trợ đọc trực tiếp:
- PDF (.pdf): Đọc văn bản Vector & Bảng qua PyMuPDF (fitz), tự động nhận diện trang Scan.
- Word (.docx): Đọc cả đoạn văn (Paragraphs) lẫn Bảng biểu (Tables -> Markdown).
- Excel (.xlsx): Chuyển từng Sheet & dòng dữ liệu thành bảng Markdown chuẩn để AI tra cứu.
- Text / Markdown / CSV / JSON (.txt, .md, .csv, .json).
- Hình ảnh (.png, .jpg, .jpeg, .webp): Hỗ trợ trích xuất Base64 cho Vision VLM hoặc OCR.
"""

from pathlib import Path
from typing import Any
import pymupdf as fitz  # PyMuPDF
import docx
import openpyxl
from app.config import settings
from app.db.database import load_private_seed_data
from app.multimodal.ocr_engine import extract_text_from_image

SUPPORTED_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".xlsx",
    ".txt",
    ".md",
    ".csv",
    ".json",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
}


def _get_scanned_pdf_text_cache() -> dict[tuple[str, int], str]:
    """Đọc bộ đệm văn bản PDF Scan nội bộ từ file local `data/private_seed_data.json` (đã ẩn khỏi Git)."""
    raw_map = load_private_seed_data().get("scanned_pdf_text_cache", {})
    out: dict[tuple[str, int], str] = {}
    for k, v in raw_map.items():
        if "::" in k:
            fname, p_str = k.rsplit("::", 1)
            if p_str.isdigit():
                out[(fname, int(p_str))] = v
    return out


def load_pdf(file_path: Path, run_ocr_on_scanned: bool = False) -> list[dict[str, Any]]:
    """
    Đọc từng trang PDF, tự động xuất ảnh trang PDF ra /static/catalog_images/
    và bóc tách nội dung (kể cả các trang PDF Scan) để hiển thị trực tiếp ảnh bản vẽ/đơn hàng trong Chat.
    """
    import hashlib

    pages_data: list[dict[str, Any]] = []
    static_img_dir = Path(__file__).resolve().parent.parent / "static" / "catalog_images"
    static_img_dir.mkdir(parents=True, exist_ok=True)
    file_prefix = hashlib.md5(file_path.name.encode("utf-8")).hexdigest()[:6]
    scanned_cache = _get_scanned_pdf_text_cache()

    with fitz.open(str(file_path)) as doc:
        for idx, page in enumerate(doc):
            page_num = idx + 1
            img_fname = f"pdf_{file_prefix}_p{page_num}.png"
            img_out_path = static_img_dir / img_fname
            text = page.get_text("text").strip()
            if not img_out_path.exists():
                pix = page.get_pixmap(dpi=150)
                pix.save(str(img_out_path))
                txt_up = text.upper()
                has_tb = any(kw in txt_up for kw in settings.CAD_TITLEBLOCK_KEYWORDS)
                if "banve" in file_path.name.lower() or has_tb:
                    try:
                        from PIL import Image
                        im = Image.open(str(img_out_path))
                        if im.height > im.width:
                            im.transpose(Image.Transpose.ROTATE_90).save(str(img_out_path))
                    except Exception:
                        pass
            img_md = f"![Bản vẽ {file_path.name} - Trang {page_num}](/static/catalog_images/{img_fname})"
            cached_scan = scanned_cache.get((file_path.name, page_num))
            if cached_scan:
                text = cached_scan
            elif len(text) < 25 and run_ocr_on_scanned:
                img_bytes = img_out_path.read_bytes()
                ocr_text = extract_text_from_image(img_bytes, use_vlm_fallback=True)
                if ocr_text.strip():
                    text = ocr_text.strip()

            if not text:
                text = f"[Trang {page_num} của file {file_path.name} là bản vẽ/hình ảnh scan]"

            full_page_text = f"{img_md}\n{text}"
            pages_data.append({"page": page_num, "text": full_page_text})
    return pages_data


def render_pdf_first_page_base64(file_path: Path, dpi: int = 160) -> str:
    """Render trang đầu tiên của file PDF ra Base64 PNG để gửi cho Vision Model (qwen2.5vl:7b) khi cần."""
    import base64

    with fitz.open(str(file_path)) as doc:
        if len(doc) == 0:
            return ""
        pix = doc[0].get_pixmap(dpi=dpi)
        return base64.b64encode(pix.tobytes("png")).decode("utf-8")


def load_docx(file_path: Path) -> list[dict[str, Any]]:
    """Đọc toàn bộ văn bản và bảng biểu từ file Word (.docx)."""
    document = docx.Document(str(file_path))
    blocks: list[str] = []

    for p in document.paragraphs:
        if p.text.strip():
            blocks.append(p.text.strip())

    for table in document.tables:
        md_rows: list[str] = []
        for r_idx, row in enumerate(table.rows):
            cells = [c.text.strip().replace("\n", " ") for c in row.cells]
            md_rows.append("| " + " | ".join(cells) + " |")
            if r_idx == 0:
                md_rows.append("| " + " | ".join(["---"] * len(cells)) + " |")
        if md_rows:
            blocks.append("\n".join(md_rows))

    full_text = "\n\n".join(blocks).strip()
    return [{"page": 1, "text": full_text or f"[File Word rỗng: {file_path.name}]"}]


def load_xlsx(file_path: Path, rows_per_block: int = 3) -> list[dict[str, Any]]:
    """
    Đọc từng Sheet trong file Excel (.xlsx), tự động trích xuất cả hình ảnh mặt cắt nhúng
    trong các dòng (nếu có) lưu ra app/static/catalog_images/ và chia thành các khối bảng
    Markdown (3 dòng/khối) giữ nguyên tiêu đề cột Header ở mỗi khối để tra cứu RAG chuẩn 100%.
    """
    import hashlib
    import re

    wb = openpyxl.load_workbook(str(file_path), data_only=True)
    pages_data: list[dict[str, Any]] = []
    block_counter = 1

    # Thư mục lưu hình ảnh mặt cắt trích xuất từ Excel
    static_img_dir = Path(__file__).resolve().parent.parent / "static" / "catalog_images"
    static_img_dir.mkdir(parents=True, exist_ok=True)
    file_prefix = hashlib.md5(file_path.name.encode("utf-8")).hexdigest()[:6]

    for sheet_idx, sheet_name in enumerate(wb.sheetnames):
        ws = wb[sheet_name]

        # 1. Thu thập toàn bộ hình ảnh nhúng trong Sheet theo chỉ số dòng (0-based row index)
        row_images_map: dict[int, str] = {}
        for img_idx, img in enumerate(getattr(ws, "_images", [])):
            try:
                anchor_from = getattr(img.anchor, "_from", None)
                r_idx = getattr(anchor_from, "row", None)
                if r_idx is not None and hasattr(img, "_data"):
                    img_bytes = img._data()
                    ext = getattr(img, "format", "png") or "png"
                    ext = ext.lower().lstrip(".")
                    if ext not in ("png", "jpg", "jpeg", "webp", "gif"):
                        ext = "png"
                    img_fname = f"xlsx_{file_prefix}_s{sheet_idx + 1}_r{r_idx + 1}.{ext}"
                    img_out_path = static_img_dir / img_fname
                    if not img_out_path.exists():
                        img_out_path.write_bytes(img_bytes)
                    row_images_map[int(r_idx)] = f"/static/catalog_images/{img_fname}"
            except Exception:
                continue

        # 2. Đọc các dòng dữ liệu kèm tọa độ dòng gốc (0-based) để ghép đúng ảnh mặt cắt
        raw_rows_with_idx: list[tuple[int, list[str]]] = []
        for r_idx, row in enumerate(ws.iter_rows(values_only=True)):
            has_text = any(cell is not None and str(cell).strip() != "" for cell in row)
            if not has_text and r_idx not in row_images_map:
                continue
            cells = [str(c).strip().replace("\n", " ") if c is not None else "" for c in row]
            while cells and cells[-1] == "":
                cells.pop()
            if cells or r_idx in row_images_map:
                raw_rows_with_idx.append((r_idx, cells))

        if not raw_rows_with_idx:
            continue

        max_cols = max(max(len(r) for _, r in raw_rows_with_idx), 1)
        normalized_rows: list[tuple[int, list[str]]] = [
            (r_idx, r + [""] * (max_cols - len(r))) for r_idx, r in raw_rows_with_idx
        ]

        _, first_row_cells = normalized_rows[0]
        headers = [
            h if h else f"Cột_{i + 1}" for i, h in enumerate(first_row_cells)
        ]
        data_rows = normalized_rows[1:] if len(normalized_rows) > 1 else []

        # Xác định cột "Hình ảnh" và cột "Mã hàng hóa" (nếu có)
        img_col_idx = next(
            (i for i, h in enumerate(headers) if "hình" in h.lower() or "ảnh" in h.lower()),
            None,
        )
        code_col_idx = next(
            (i for i, h in enumerate(headers) if "mã" in h.lower()),
            None,
        )

        header_md = "| " + " | ".join(headers) + " |"
        sep_md = "| " + " | ".join(["---"] * len(headers)) + " |"

        if not data_rows:
            pages_data.append(
                {
                    "page": block_counter,
                    "text": f"### Bảng Excel [{file_path.name}] - Sheet: {sheet_name}\n{header_md}\n{sep_md}",
                }
            )
            block_counter += 1
            continue

        for start_idx in range(0, len(data_rows), rows_per_block):
            batch = data_rows[start_idx : start_idx + rows_per_block]
            row_start_num = batch[0][0] + 1
            row_end_num = batch[-1][0] + 1
            block_lines: list[str] = [
                f"### Bảng Excel [{file_path.name}] - Sheet: {sheet_name} (Dòng {row_start_num}–{row_end_num})",
                header_md,
                sep_md,
            ]
            for orig_r_idx, r in batch:
                row_copy = list(r)
                img_url = row_images_map.get(orig_r_idx, "")
                code_val = (
                    row_copy[code_col_idx]
                    if code_col_idx is not None and code_col_idx < len(row_copy)
                    else f"Dòng {orig_r_idx + 1}"
                )
                clean_code = re.sub(r"\s+", " ", code_val).strip()

                if img_url and img_col_idx is not None and img_col_idx < len(row_copy):
                    if not row_copy[img_col_idx]:
                        row_copy[img_col_idx] = f"![Mặt cắt {clean_code}]({img_url})"

                block_lines.append("| " + " | ".join(row_copy) + " |")

            pages_data.append({"page": block_counter, "text": "\n".join(block_lines)})
            block_counter += 1

    wb.close()
    if not pages_data:
        return [{"page": 1, "text": f"[File Excel rỗng: {file_path.name}]"}]
    return pages_data


def load_document(file_path: str | Path, run_ocr: bool = False) -> list[dict[str, Any]]:
    """Hàm tổng hợp tự động nhận diện đuôi file và trích xuất nội dung theo từng trang."""
    path = Path(file_path)
    ext = path.suffix.lower()

    if ext == ".pdf":
        return load_pdf(path, run_ocr_on_scanned=run_ocr)
    if ext == ".docx":
        return load_docx(path)
    if ext == ".xlsx":
        return load_xlsx(path)
    if ext in {".txt", ".md", ".csv", ".json"}:
        content = path.read_text(encoding="utf-8", errors="ignore").strip()
        return [{"page": 1, "text": content}]
    if ext in {".png", ".jpg", ".jpeg", ".webp"}:
        ocr_text = (
            extract_text_from_image(path, use_vlm_fallback=True)
            if run_ocr
            else f"[Hình ảnh đính kèm: {path.name}]"
        )
        return [{"page": 1, "text": ocr_text}]

    raise ValueError(f"Định dạng file chưa được hỗ trợ: {ext}")

