"""
Module cắt nhỏ văn bản thông minh (Text Chunking - Giai đoạn 4).
Giữ nguyên ngữ cảnh câu/đoạn văn và bảng biểu, đính kèm đầy đủ Metadata (tên file, số trang)
để khi AI trả lời có thể trích dẫn chính xác [Nguồn: Tên file - Trang X].
"""

from typing import Any


def split_text_into_chunks(
    text: str,
    chunk_size: int = 1800,
    chunk_overlap: int = 150,
) -> list[str]:
    """Cắt văn bản dài thành các đoạn vừa phải có phần gối đầu (overlap)."""
    cleaned = text.strip()
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    paragraphs = cleaned.split("\n\n")
    chunks: list[str] = []
    current = ""

    for para in paragraphs:
        para = para.strip()
        if not para:
            continue
        if len(current) + len(para) + 2 <= chunk_size:
            current = f"{current}\n\n{para}".strip() if current else para
        else:
            if current:
                chunks.append(current)
                overlap_tail = current[-chunk_overlap:] if chunk_overlap > 0 else ""
                current = f"{overlap_tail}\n{para}".strip()
            else:
                # Đoạn văn đơn lẻ quá dài -> cắt theo kích thước chunk_size
                step = max(chunk_size - chunk_overlap, 200)
                for i in range(0, len(para), step):
                    chunks.append(para[i : i + chunk_size])
                current = ""

    if current:
        chunks.append(current)
    return chunks


def build_document_chunks(
    doc_id: str,
    filename: str,
    pages_data: list[dict[str, Any]],
    chunk_size: int = 1800,
    chunk_overlap: int = 150,
) -> list[dict[str, Any]]:
    """Chuyển danh sách trang tài liệu thành danh sách Chunks chuẩn để đưa vào Vector DB."""
    all_chunks: list[dict[str, Any]] = []
    chunk_counter = 0

    for page_obj in pages_data:
        page_num = page_obj.get("page", 1)
        page_text = page_obj.get("text", "")
        pieces = split_text_into_chunks(
            page_text, chunk_size=chunk_size, chunk_overlap=chunk_overlap
        )
        for piece in pieces:
            chunk_counter += 1
            all_chunks.append(
                {
                    "id": f"{doc_id}_c{chunk_counter}",
                    "doc_id": doc_id,
                    "filename": filename,
                    "page": page_num,
                    "chunk_index": chunk_counter,
                    "text": piece,
                }
            )
    return all_chunks

