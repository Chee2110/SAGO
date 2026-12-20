"""
Module nhận diện chữ OCR từ ảnh chụp và PDF Scan (Giai đoạn 5 & Nâng cấp Kết hợp OCR + Vision AI).
- Ưu tiên chạy OCR chuyên dụng trên CPU (RapidOCR / PaddleOCR) để bắt chính xác từng ký tự mã hàng, con số kích thước.
- Kết hợp với Vision AI (qwen2.5vl:7b) để đọc hiểu bố cục kỹ thuật, bảng kê vật tư (BOM) và hình thái mặt cắt.
"""

from pathlib import Path
from app.config import settings
from app.multimodal.vision_extractor import analyze_image_with_vlm

_cpu_ocr_engine = None
_cpu_ocr_checked = False


def _get_cpu_ocr():
    """Khởi tạo bộ OCR chạy trên CPU (hỗ trợ RapidOCR hoặc PaddleOCR nếu đã cài đặt)."""
    global _cpu_ocr_engine, _cpu_ocr_checked
    if _cpu_ocr_checked:
        return _cpu_ocr_engine
    _cpu_ocr_checked = True

    try:
        from rapidocr_onnxruntime import RapidOCR

        _cpu_ocr_engine = ("rapidocr", RapidOCR())
        return _cpu_ocr_engine
    except Exception:
        pass

    try:
        from paddleocr import PaddleOCR

        _cpu_ocr_engine = (
            "paddleocr",
            PaddleOCR(
                use_angle_cls=True,
                lang="vi",
                use_gpu=settings.OCR_USE_GPU,
                show_log=False,
            ),
        )
        return _cpu_ocr_engine
    except Exception:
        pass

    return None


def extract_text_from_image(
    image_path_or_bytes: str | Path | bytes, use_vlm_fallback: bool = True
) -> str:
    """
    Nhận diện toàn bộ chữ, mã hiệu và con số từ ảnh bằng CPU OCR (RapidOCR/PaddleOCR),
    hoặc fallback sang Vision Model (qwen2.5vl:7b).
    """
    engine_pair = _get_cpu_ocr()
    if engine_pair is not None and isinstance(image_path_or_bytes, (str, Path)):
        engine_type, engine = engine_pair
        try:
            if engine_type == "rapidocr":
                result, _ = engine(str(image_path_or_bytes))
                if result:
                    lines = [item[1] for item in result if float(item[2]) >= 0.45]
                    if lines:
                        return "\n".join(lines)
            elif engine_type == "paddleocr":
                result = engine.ocr(str(image_path_or_bytes), cls=True)
                lines = []
                if result and result[0]:
                    for line in result[0]:
                        text_val = line[1][0]
                        conf = line[1][1]
                        if conf >= 0.5:
                            lines.append(text_val)
                if lines:
                    return "\n".join(lines)
        except Exception:
            pass

    if use_vlm_fallback:
        try:
            return analyze_image_with_vlm(
                image_path_or_bytes,
                prompt=(
                    "Hãy thực hiện OCR và phân tích kỹ thuật bức ảnh này:\n"
                    "1. Ghi lại CHÍNH XÁC toàn bộ chữ, mã hàng hóa, tên hãng, con số kích thước (mm), tỉ trọng (kg/m) hoặc bảng biểu có trên ảnh.\n"
                    "2. Nhận diện loại đối tượng trong ảnh (Mặt cắt thanh nhôm / Bản vẽ kỹ thuật cửa / Bảng kê vật tư BOM / Đơn hàng) và nêu rõ chủng loại bộ phận (Khung bao, Cánh cửa đi, Cánh cửa sổ, Đố T, Nẹp kính, Hộp...)."
                ),
            )
        except Exception as e:
            return f"[Không thể OCR ảnh: {e}]"
    return ""
