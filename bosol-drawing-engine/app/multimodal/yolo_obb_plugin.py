"""
Plugin YOLOv11m-obb (Module B — tùy chọn cắm-rút) cho SAGO × BOSOL AI.
Nhân bản từ trọng số `runs/yolo/exp_v2/weights/best.pt` của dự án `archdoor-2d-to-bom`.

Cơ chế tự thích ứng:
- Trên VPS (4 GB RAM, không có GPU / PyTorch): tự động tắt gọn (`disabled_light_mode`), 0 MB RAM tốn thêm.
- Trên máy local RTX 5050: tự động bật nếu có `ultralytics` trong Python hiện tại, HOẶC gọi qua
  môi trường Python `YOLO_OBB_PYTHON` (mặc định tự nhận venv `archdoor-2d-to-bom/.venv` nếu tồn tại).
- Phát hiện 9 vùng kỹ thuật trên bản vẽ cửa vòm & xuất ảnh vẽ khung OBB để người dùng kiểm tra trực quan.
"""

from __future__ import annotations

import json
import os
import subprocess
import time
from pathlib import Path
from typing import Any

from app.config import BASE_DIR

OVERLAY_DIR: Path = BASE_DIR / "data" / "uploads" / "obb_overlays"
DEFAULT_WEIGHTS: Path = BASE_DIR / "models" / "archdoor_yolo11m_obb.pt"
EXTERNAL_VENV_PYTHON = Path(
    os.getenv(
        "YOLO_OBB_PYTHON",
        r"C:\Users\Admin\Desktop\From Drawings to Decisions\archdoor-2d-to-bom\.venv\Scripts\python.exe",
    )
)

CLASS_LABELS_VI: dict[str, str] = {
    "Arch_Radius": "Bán kính R",
    "Arc_Length": "Chiều dài cung lốc",
    "Linear_Dimensions": "Kích thước phủ bì",
    "Door_Spec_Block": "Thông số kỹ thuật cửa",
    "Order_Info_Header": "Thông tin khách / đơn",
    "Requirement_Notes": "Ghi chú yêu cầu",
    "Profile_Section_Detail": "Mặt cắt thanh nhôm",
    "Fabrication_Callout": "Công thức gia công / phôi",
    "Title_Block": "Khung tên bản vẽ",
}

CATEGORY_COLORS_BGR: dict[str, tuple[int, int, int]] = {
    "Arch_Radius": (38, 38, 220),
    "Arc_Length": (12, 88, 234),
    "Linear_Dimensions": (235, 99, 37),
    "Door_Spec_Block": (105, 150, 5),
    "Order_Info_Header": (178, 145, 8),
    "Requirement_Notes": (237, 58, 124),
    "Profile_Section_Detail": (119, 39, 219),
    "Fabrication_Callout": (4, 138, 202),
    "Title_Block": (105, 85, 71),
}

_LOCAL_YOLO_MODEL = None
_HAS_INPROCESS_ULTRA: bool | None = None


def _resolve_weights_path() -> Path:
    env_w = os.getenv("YOLO_OBB_WEIGHTS", "").strip()
    if env_w:
        return Path(env_w)
    return DEFAULT_WEIGHTS


def _can_import_ultralytics() -> bool:
    global _HAS_INPROCESS_ULTRA
    if _HAS_INPROCESS_ULTRA is None:
        try:
            import ultralytics  # noqa: F401
            _HAS_INPROCESS_ULTRA = True
        except Exception:
            _HAS_INPROCESS_ULTRA = False
    return _HAS_INPROCESS_ULTRA


def _is_enabled_flag() -> bool:
    flag = os.getenv("ENABLE_YOLO_OBB", "auto").strip().lower()
    if flag in ("0", "false", "no", "off"):
        return False
    return True


def get_yolo_obb_status() -> dict[str, Any]:
    weights = _resolve_weights_path()
    weights_ok = weights.exists()
    enabled = _is_enabled_flag()
    inproc = _can_import_ultralytics()
    ext_py = EXTERNAL_VENV_PYTHON.exists() and weights_ok

    if not enabled:
        return {"available": False, "mode": "disabled_by_env", "weightsPath": str(weights)}
    if not weights_ok:
        return {"available": False, "mode": "weights_missing", "weightsPath": str(weights)}
    if inproc:
        return {"available": True, "mode": "in_process", "weightsPath": str(weights)}
    if ext_py:
        return {"available": True, "mode": "external_venv", "weightsPath": str(weights)}
    return {"available": False, "mode": "disabled_light_mode", "weightsPath": str(weights)}


def _draw_overlay(image_path: Path, detections: list[dict[str, Any]], out_path: Path) -> bool:
    try:
        import cv2
        import numpy as np

        img = cv2.imread(str(image_path))
        if img is None:
            return False
        for d in detections:
            corners = d.get("corners") or []
            if len(corners) != 4:
                continue
            pts = np.asarray(corners, dtype=np.int32).reshape(4, 2)
            cat = str(d.get("category") or "")
            color = CATEGORY_COLORS_BGR.get(cat, (29, 78, 216))
            cv2.polylines(img, [pts], isClosed=True, color=color, thickness=2)
            x0, y0 = int(pts[0][0]), max(18, int(pts[0][1]) - 6)
            label = f"{cat} {float(d.get('confidence') or 0):.2f}"
            cv2.putText(img, label, (x0, y0), cv2.FONT_HERSHEY_SIMPLEX, 0.52, color, 2, cv2.LINE_AA)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(out_path), img)
        return True
    except Exception:
        return False


def _run_in_process(image_path: Path, weights_path: Path, conf_th: float) -> list[dict[str, Any]]:
    global _LOCAL_YOLO_MODEL
    from ultralytics import YOLO

    if _LOCAL_YOLO_MODEL is None:
        _LOCAL_YOLO_MODEL = YOLO(str(weights_path))
    results = _LOCAL_YOLO_MODEL.predict(source=str(image_path), conf=conf_th, verbose=False)
    dets: list[dict[str, Any]] = []
    for res in results:
        names = res.names or {}
        if getattr(res, "obb", None) is None:
            continue
        polys = res.obb.xyxyxyxy.cpu().tolist()
        clss = res.obb.cls.cpu().tolist()
        confs = res.obb.conf.cpu().tolist()
        for poly, c_idx, cf in zip(polys, clss, confs):
            cat = str(names.get(int(c_idx), f"cls_{int(c_idx)}"))
            dets.append(
                {
                    "category": cat,
                    "labelVi": CLASS_LABELS_VI.get(cat, cat),
                    "confidence": round(float(cf), 3),
                    "corners": [[round(float(x), 1), round(float(y), 1)] for x, y in poly],
                }
            )
    return dets


def _run_external_venv(image_path: Path, weights_path: Path, conf_th: float) -> list[dict[str, Any]]:
    helper = (
        "import json, sys; from ultralytics import YOLO; "
        "m = YOLO(sys.argv[1]); "
        "r = m.predict(source=sys.argv[2], conf=float(sys.argv[3]), verbose=False); "
        "out = []; "
        "[\n"
        "  out.append({'category': str(res.names.get(int(c), c)), 'confidence': round(float(cf), 3), "
        "  'corners': [[round(float(x),1), round(float(y),1)] for x,y in poly]}) "
        "  for res in r if getattr(res,'obb',None) is not None "
        "  for poly,c,cf in zip(res.obb.xyxyxyxy.cpu().tolist(), res.obb.cls.cpu().tolist(), res.obb.conf.cpu().tolist())\n"
        "]; "
        "print('__YOLO_JSON__' + json.dumps(out))"
    )
    proc = subprocess.run(
        [str(EXTERNAL_VENV_PYTHON), "-c", helper, str(weights_path), str(image_path), str(conf_th)],
        capture_output=True,
        text=True,
        timeout=90,
        check=False,
    )
    if proc.returncode != 0:
        raise RuntimeError((proc.stderr or proc.stdout or "YOLO subprocess failed")[:300])
    for line in proc.stdout.splitlines():
        if line.startswith("__YOLO_JSON__"):
            raw = json.loads(line[len("__YOLO_JSON__") :])
            for d in raw:
                d["labelVi"] = CLASS_LABELS_VI.get(d["category"], d["category"])
            return raw
    return []


def detect_drawing_regions_obb(
    image_path: Path,
    file_md5: str = "tmp",
    conf_th: float = 0.25,
) -> dict[str, Any]:
    """Chạy YOLOv11m-obb nếu khả dụng; tự fallback nhẹ nhàng khi chạy trên VPS không GPU."""
    status = get_yolo_obb_status()
    if not status["available"]:
        return {
            "enabled": False,
            "mode": status["mode"],
            "regionCount": 0,
            "regions": [],
            "regionSummaryVi": {},
            "overlayUrl": "",
            "latencyMs": 0.0,
        }

    if not image_path.exists():
        return {
            "enabled": False,
            "mode": "image_missing",
            "regionCount": 0,
            "regions": [],
            "regionSummaryVi": {},
            "overlayUrl": "",
            "latencyMs": 0.0,
        }

    t0 = time.perf_counter()
    weights_path = Path(status["weightsPath"])
    try:
        if status["mode"] == "in_process":
            dets = _run_in_process(image_path, weights_path, conf_th)
        else:
            dets = _run_external_venv(image_path, weights_path, conf_th)

        overlay_name = f"obb_{file_md5}.png"
        overlay_path = OVERLAY_DIR / overlay_name
        has_overlay = _draw_overlay(image_path, dets, overlay_path)

        summary_vi: dict[str, int] = {}
        for d in dets:
            lbl = d.get("labelVi") or d.get("category")
            summary_vi[lbl] = summary_vi.get(lbl, 0) + 1

        return {
            "enabled": True,
            "mode": status["mode"],
            "regionCount": len(dets),
            "regions": dets,
            "regionSummaryVi": summary_vi,
            "overlayUrl": f"/api/drawing/obb-overlay/{overlay_name}" if has_overlay else "",
            "latencyMs": round((time.perf_counter() - t0) * 1000.0, 1),
        }
    except Exception as exc:
        return {
            "enabled": False,
            "mode": "fallback_error",
            "error": str(exc)[:200],
            "regionCount": 0,
            "regions": [],
            "regionSummaryVi": {},
            "overlayUrl": "",
            "latencyMs": round((time.perf_counter() - t0) * 1000.0, 1),
        }
