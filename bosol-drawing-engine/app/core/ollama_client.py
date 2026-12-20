import subprocess
import time
from typing import Generator, Any
import httpx
from app.config import settings


def ensure_ollama_running(base_url: str | None = None) -> bool:
    """Đảm bảo tiến trình Ollama Server (port 11434) đang chạy; nếu tắt thì tự động bật ngầm."""
    url = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
    try:
        with httpx.Client(timeout=2.0) as client:
            r = client.get(f"{url}/api/tags")
            if r.status_code == 200:
                return True
    except Exception:
        pass

    try:
        # Khởi chạy ollama serve ở chế độ tiến trình độc lập trên Windows
        creation_flags = 0x00000008 | 0x00000200 | 0x08000000
        subprocess.Popen(
            ["ollama", "serve"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=creation_flags,
        )
        for _ in range(10):
            time.sleep(0.6)
            try:
                with httpx.Client(timeout=2.0) as client:
                    if client.get(f"{url}/api/tags").status_code == 200:
                        return True
            except Exception:
                continue
    except Exception:
        pass
    return False


class OllamaClient:
    """
    Client kết nối trực tiếp với Ollama Local Server (http://localhost:11434).
    Hỗ trợ đầy đủ:
    - Chat thông thường & Chat Streaming (Giai đoạn 1 & 2)
    - Tạo Vector Embedding (Giai đoạn 3 & 4)
    - Đọc ảnh Vision VLM & Trích xuất JSON chuẩn (Giai đoạn 5)
    - Tool Calling cho AI Agent (Giai đoạn 6)
    """

    def __init__(self, base_url: str | None = None, timeout: int | None = None):
        self.base_url = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
        self.timeout = timeout or settings.OLLAMA_TIMEOUT

    def check_health(self) -> dict[str, Any]:
        """Kiểm tra Ollama Server có đang chạy không (tự động bật nếu tắt) và liệt kê các model đã cài."""
        try:
            with httpx.Client(timeout=3.0) as client:
                resp = client.get(f"{self.base_url}/api/tags")
                resp.raise_for_status()
        except Exception:
            ensure_ollama_running(self.base_url)

        try:
            with httpx.Client(timeout=5.0) as client:
                resp = client.get(f"{self.base_url}/api/tags")
                resp.raise_for_status()
                models = [m["name"] for m in resp.json().get("models", [])]
                return {
                    "connected": True,
                    "base_url": self.base_url,
                    "configured_llm": settings.OLLAMA_LLM_MODEL,
                    "configured_vision": settings.OLLAMA_VISION_MODEL,
                    "configured_embedding": settings.OLLAMA_EMBEDDING_MODEL,
                    "installed_models": models,
                }
        except Exception as e:
            return {
                "connected": False,
                "base_url": self.base_url,
                "error": str(e),
            }

    def chat(
        self,
        messages: list[dict[str, Any]],
        model: str | None = None,
        temperature: float | None = None,
        num_ctx: int | None = None,
        format_schema: dict[str, Any] | str | None = None,
        tools: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        """Gửi hội thoại tới Ollama và nhận toàn bộ câu trả lời (hoặc JSON / Tool Calls)."""
        payload: dict[str, Any] = {
            "model": model or settings.OLLAMA_LLM_MODEL,
            "messages": messages,
            "stream": False,
            "keep_alive": settings.OLLAMA_KEEP_ALIVE,
            "options": settings.get_ollama_options(temperature=temperature, num_ctx=num_ctx),
        }
        if format_schema is not None:
            payload["format"] = format_schema
        if tools is not None:
            payload["tools"] = tools

        with httpx.Client(timeout=self.timeout) as client:
            resp = client.post(f"{self.base_url}/api/chat", json=payload)
            resp.raise_for_status()
            return resp.json()

    def chat_stream(
        self,
        messages: list[dict[str, Any]],
        model: str | None = None,
        temperature: float | None = None,
        num_ctx: int | None = None,
        think: bool = False,
    ) -> Generator[str, None, None]:
        """
        Gửi hội thoại tới Ollama ở chế độ Streaming.
        Mặc định tắt 'think' (suy nghĩ ngầm) để AI trả lời ngay lập tức, chỉ bật khi ở chế độ Reasoning.
        """
        import json
        import time

        current_ctx = num_ctx or settings.OLLAMA_NUM_CTX
        target_model = model or settings.OLLAMA_LLM_MODEL
        supports_think = any(
            k in target_model.lower() for k in ("qwen3", "deepseek-r1", "qwq")
        )
        max_attempts = 2

        for attempt in range(max_attempts):
            payload: dict[str, Any] = {
                "model": target_model,
                "messages": messages,
                "stream": True,
                "keep_alive": settings.OLLAMA_KEEP_ALIVE,
                "options": settings.get_ollama_options(
                    temperature=temperature, num_ctx=current_ctx
                ),
            }
            if supports_think:
                payload["think"] = think
            try:
                with httpx.Client(timeout=self.timeout) as client:
                    with client.stream("POST", f"{self.base_url}/api/chat", json=payload) as resp:
                        if resp.status_code >= 500 and attempt < max_attempts - 1:
                            # Lần đầu nạp model vào VRAM bị lỗi khởi tạo CUDA/mmap -> giảm nhẹ num_ctx và thử lại ngay
                            current_ctx = min(current_ctx, 4096)
                            time.sleep(1.5)
                            continue
                        resp.raise_for_status()
                        in_thinking = False
                        for line in resp.iter_lines():
                            if not line:
                                continue
                            data = json.loads(line)
                            msg_obj = data.get("message", {})
                            think_chunk = msg_obj.get("thinking", "")
                            content_chunk = msg_obj.get("content", "")

                            if think_chunk:
                                if not in_thinking:
                                    in_thinking = True
                                    yield "<think>"
                                yield think_chunk
                            if content_chunk:
                                if in_thinking:
                                    in_thinking = False
                                    yield "</think>\n\n"
                                yield content_chunk
                        if in_thinking:
                            yield "</think>\n\n"
                        return
            except httpx.HTTPStatusError as e:
                if e.response.status_code >= 500 and attempt < max_attempts - 1:
                    current_ctx = min(current_ctx, 4096)
                    time.sleep(1.5)
                    continue
                raise

    def create_embedding(self, text: str, model: str | None = None) -> list[float]:
        """Chuyển văn bản thành mảng Vector số thực (Dùng ở Giai đoạn 3 & 4)."""
        payload = {
            "model": model or settings.OLLAMA_EMBEDDING_MODEL,
            "input": text,
        }
        with httpx.Client(timeout=60.0) as client:
            resp = client.post(f"{self.base_url}/api/embed", json=payload)
            resp.raise_for_status()
            embeddings = resp.json().get("embeddings", [])
            return embeddings[0] if embeddings else []


# Khởi tạo sẵn instance dùng chung toàn dự án
ollama_client = OllamaClient()


if __name__ == "__main__":
    # Chạy lệnh: python -m app.core.ollama_client để kiểm tra kết nối ngay lập tức
    info = ollama_client.check_health()
    print("=== TRẠNG THÁI KẾT NỐI OLLAMA ===")
    for k, v in info.items():
        print(f"- {k}: {v}")

