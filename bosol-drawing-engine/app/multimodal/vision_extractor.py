"""
Module AI Đa phương thức (Vision Language Model - Giai đoạn 5).
Sử dụng trực tiếp model thị giác qwen2.5vl:7b đã cài sẵn trên Ollama của bạn để:
- Đọc ảnh chụp bản vẽ cơ khí, trang Catalog, bảng thông số, sơ đồ.
- Trích xuất dữ liệu từ ảnh thành định dạng JSON có cấu trúc.
"""

import base64
from pathlib import Path
from typing import Any, Generator
import httpx
import json
from app.config import settings


def encode_image_base64(image_path_or_bytes: str | Path | bytes) -> str:
    """Chuyển đường dẫn file ảnh hoặc bytes ảnh thành chuỗi Base64 gửi cho Ollama Vision."""
    if isinstance(image_path_or_bytes, (str, Path)):
        raw = Path(image_path_or_bytes).read_bytes()
    else:
        raw = image_path_or_bytes
    return base64.b64encode(raw).decode("utf-8")


def analyze_image_with_vlm(
    image_path_or_bytes: str | Path | bytes,
    prompt: str = "Hãy đọc và trích xuất toàn bộ nội dung chữ, bảng thông số, mã hiệu và kích thước trong hình ảnh này.",
    model: str | None = None,
    format_schema: dict[str, Any] | str | None = None,
    num_ctx: int | None = None,
    num_predict: int | None = None,
) -> str:
    """Gửi ảnh trực tiếp tới model Vision (qwen2.5vl:7b) và nhận kết quả phân tích."""
    b64_img = encode_image_base64(image_path_or_bytes)
    opts = settings.get_ollama_options(temperature=0.1, num_ctx=num_ctx)
    if num_predict is not None:
        opts["num_predict"] = num_predict
    payload: dict[str, Any] = {
        "model": model or settings.OLLAMA_VISION_MODEL,
        "messages": [
            {
                "role": "user",
                "content": prompt,
                "images": [b64_img],
            }
        ],
        "stream": False,
        "keep_alive": settings.OLLAMA_KEEP_ALIVE,
        "options": opts,
    }
    if format_schema is not None:
        payload["format"] = format_schema

    base_url = settings.OLLAMA_BASE_URL.rstrip("/")
    from app.core.ollama_client import ensure_ollama_running

    try:
        with httpx.Client(timeout=settings.OLLAMA_TIMEOUT) as client:
            resp = client.post(f"{base_url}/api/chat", json=payload)
            resp.raise_for_status()
            return resp.json().get("message", {}).get("content", "")
    except Exception:
        ensure_ollama_running(base_url)
        try:
            with httpx.Client(timeout=settings.OLLAMA_TIMEOUT) as client:
                resp = client.post(f"{base_url}/api/chat", json=payload)
                resp.raise_for_status()
                return resp.json().get("message", {}).get("content", "")
        except Exception as e:
            return f"[Lỗi kết nối Vision Model: {e}]"


def extract_technical_evidence_with_vlm(
    base64_image: str,
    cpu_ocr_text: str = "",
    model: str | None = None,
) -> str:
    """
    Bước đọc hiểu kỹ thuật chuyên sâu bằng Vision AI (qwen2.5vl:7b) kết hợp kết quả OCR:
    Trích xuất Mã hàng, Thương hiệu, Chủng loại thanh (Khung bao/Cánh/Đố/Nẹp...),
    Hệ nhôm (55/65/Thủy lực...), Kích thước (Rộng x Cao x Dày mm) và Bảng vật tư (nếu có).
    """
    ocr_hint = (
        f"\n[Văn bản OCR quét sơ bộ từ ảnh: {cpu_ocr_text.strip()}]\n"
        if cpu_ocr_text.strip()
        else ""
    )
    prompt = (
        "Bạn là kỹ sư phân tích bản vẽ và vật tư nhôm kính. Hãy đọc bức ảnh này thật kỹ và trích xuất:"
        f"{ocr_hint}\n"
        "1. Toàn bộ chữ, mã hàng hóa (ví dụ: 65 701A, C3209, R60-01...), tên thương hiệu (BLK, Xingfa, OWIN, Yangli, SeaAluk, Rolan...) nếu có trên ảnh.\n"
        "2. Các con số kích thước (Rộng x Cao x Độ dày mm, bán kính R, chiều dài, số lượng).\n"
        "3. Chủng loại kỹ thuật của đối tượng trong ảnh (Khung bao cửa đi, Khung bao cửa sổ, Cánh cửa đi, Cánh lùa, Đố T, Nẹp kính, Thanh hộp, hay Bản vẽ cửa / Bảng báo giá).\n"
        "Trình bày ngắn gọn, chính xác tuyệt đối các mã số đọc được, không suy đoán mã số bị mờ."
    )
    payload: dict[str, Any] = {
        "model": model or settings.OLLAMA_VISION_MODEL,
        "messages": [
            {
                "role": "user",
                "content": prompt,
                "images": [base64_image],
            }
        ],
        "stream": False,
        "keep_alive": settings.OLLAMA_KEEP_ALIVE,
        "options": {
            **settings.get_ollama_options(temperature=0.1),
            "num_predict": 450,
        },
    }
    base_url = settings.OLLAMA_BASE_URL.rstrip("/")
    try:
        with httpx.Client(timeout=45.0) as client:
            resp = client.post(f"{base_url}/api/chat", json=payload)
            resp.raise_for_status()
            return resp.json().get("message", {}).get("content", "").strip()
    except Exception:
        return ""


def stream_vision_chat(
    messages: list[dict[str, Any]],
    base64_images: list[str],
    model: str | None = None,
) -> Generator[str, None, None]:
    """Chat Streaming kèm hình ảnh qua model Vision (qwen2.5vl:7b)."""
    formatted_msgs = [dict(m) for m in messages]
    if formatted_msgs and base64_images:
        formatted_msgs[-1]["images"] = base64_images

    payload = {
        "model": model or settings.OLLAMA_VISION_MODEL,
        "messages": formatted_msgs,
        "stream": True,
        "keep_alive": settings.OLLAMA_KEEP_ALIVE,
        "options": settings.get_ollama_options(temperature=0.2),
    }
    base_url = settings.OLLAMA_BASE_URL.rstrip("/")
    with httpx.Client(timeout=settings.OLLAMA_TIMEOUT) as client:
        with client.stream("POST", f"{base_url}/api/chat", json=payload) as resp:
            resp.raise_for_status()
            for line in resp.iter_lines():
                if not line:
                    continue
                data = json.loads(line)
                chunk = data.get("message", {}).get("content", "")
                if chunk:
                    yield chunk

