import os
from pathlib import Path
from dotenv import load_dotenv

# Tự động nạp các biến môi trường từ file .env ở thư mục gốc dự án
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Quản lý tập trung toàn bộ cấu hình Model và kết nối Ollama của dự án."""

    # 1. Kết nối Ollama Runtime
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    OLLAMA_TIMEOUT: int = int(os.getenv("OLLAMA_TIMEOUT", "180"))

    # 2. Danh sách Model theo từng nhiệm vụ
    OLLAMA_LLM_MODEL: str = os.getenv("OLLAMA_LLM_MODEL", "qwen2.5:7b")
    OLLAMA_FAST_MODEL: str = os.getenv("OLLAMA_FAST_MODEL", "qwen3.5:4b")
    OLLAMA_VISION_MODEL: str = os.getenv("OLLAMA_VISION_MODEL", "qwen2.5vl:7b")
    OLLAMA_EMBEDDING_MODEL: str = os.getenv("OLLAMA_EMBEDDING_MODEL", "qwen3-embedding:0.6b")
    RERANKER_MODEL: str = os.getenv("RERANKER_MODEL", "Qwen/Qwen3-Reranker-0.6B")

    # 3. Tham số suy luận của LLM (Context Window, Temperature, Keep Alive)
    OLLAMA_NUM_CTX: int = int(os.getenv("OLLAMA_NUM_CTX", "4096"))
    OLLAMA_NUM_PREDICT: int = int(os.getenv("OLLAMA_NUM_PREDICT", "2048"))
    OLLAMA_TEMPERATURE: float = float(os.getenv("OLLAMA_TEMPERATURE", "0.2"))
    OLLAMA_KEEP_ALIVE: str = os.getenv("OLLAMA_KEEP_ALIVE", "30m")

    # 4. Phân bổ phần cứng (GPU vs CPU)
    OCR_USE_GPU: bool = os.getenv("OCR_USE_GPU", "false").lower() == "true"
    RERANKER_DEVICE: str = os.getenv("RERANKER_DEVICE", "cpu")

    # 5. Database & Lưu trữ
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/bosol_ai"
    )
    CHROMA_DB_PATH: Path = BASE_DIR / os.getenv("CHROMA_DB_PATH", "./data/chroma_db")
    UPLOAD_DIR: Path = BASE_DIR / os.getenv("UPLOAD_DIR", "./data/uploads")
    KNOWLEDGE_BASE_DIR: Path = BASE_DIR / os.getenv(
        "KNOWLEDGE_BASE_DIR", "./training/knowledge_base"
    )
    CAD_TITLEBLOCK_KEYWORDS: tuple[str, ...] = tuple(
        k.strip().upper()
        for k in os.getenv("CAD_TITLEBLOCK_KEYWORDS", "").split(",")
        if k.strip()
    )

    @classmethod
    def get_ollama_options(
        cls, temperature: float | None = None, num_ctx: int | None = None
    ) -> dict:
        """Trả về bộ options chuẩn để truyền vào mọi lệnh gọi Ollama API."""
        return {
            "temperature": temperature if temperature is not None else cls.OLLAMA_TEMPERATURE,
            "num_ctx": num_ctx if num_ctx is not None else cls.OLLAMA_NUM_CTX,
            "num_predict": cls.OLLAMA_NUM_PREDICT,
        }


settings = Settings()

