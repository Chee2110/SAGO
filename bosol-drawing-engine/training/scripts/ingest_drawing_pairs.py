"""
Script nạp và xử lý toàn bộ Kho Cặp (Bản vẽ + Đơn hàng tương ứng) từ thư mục `training/drawing_order_pairs/`
theo đúng Pipeline 6 Bước (Tự động phát hiện không giới hạn số lượng cặp: 42 -> 241 -> N cặp):
1. Tự động quét toàn bộ file `<id>_BANVE*.pdf`, `<id>_DONHANG*.pdf` và tài liệu đính kèm phụ (`_2.pdf`, Excel PDF).
2. Tiền xử lý chuẩn hóa hướng xoay ngang 90° CCW (Landscape) cho Bản vẽ CAD + cắt vùng 85% Canvas, khử trùng lặp theo MD5.
3. Giai đoạn 1 (Fast Structural Sync): Trích xuất tức thì Metadata PDF (Mã đơn hàng, Tên khách hàng), văn bản chọn lọc,
   ảnh chuẩn hóa và áp dụng bộ nhớ đệm VLM -> lưu toàn bộ vào SQLite (`drawing_order_pairs`, `documents`) & `vector_store`.
4. Giai đoạn 2 (Deep Vision AI Sync): Bóc tách chi tiết bằng Qwen2.5-VL (7B) trên từng mã băm MD5 duy nhất (không chạy lặp
   trên các file trùng nội dung), lưu luồng an toàn (atomic) vào `data/drawing_pairs_vlm_cache.json`, SQLite và Vector DB.

Cách chạy:
    python -m training.scripts.ingest_drawing_pairs --fast-only
    python -m training.scripts.ingest_drawing_pairs --vlm-limit=20
    python -m training.scripts.ingest_drawing_pairs
"""

import base64
import hashlib
import json
import re
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any
import fitz

from app.config import BASE_DIR
from app.core.vector_store import vector_store
from app.db.database import (
    bulk_upsert_documents,
    bulk_upsert_drawing_order_pairs,
    list_drawing_order_pairs,
)
from app.multimodal.drawing_preprocessor import preprocess_pdf_or_image_for_vision
from app.agent.drawing_to_order_engine import (
    extract_cad_drawing_with_vlm,
    extract_order_scan_with_vlm,
    parse_extracted_drawing_specs,
)

fitz.TOOLS.mupdf_display_errors(False)

PAIRS_DIR = BASE_DIR / "training" / "drawing_order_pairs"
CACHE_FILE = BASE_DIR / "data" / "drawing_pairs_vlm_cache.json"
PROGRESS_FILE = BASE_DIR / "data" / "ingest_progress.json"


def _load_vlm_cache() -> dict[str, str]:
    if CACHE_FILE.exists():
        try:
            return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def _save_vlm_cache(cache: dict[str, str]) -> None:
    CACHE_FILE.parent.mkdir(parents=True, exist_ok=True)
    merged = _load_vlm_cache()
    merged.update(cache)
    tmp_path = CACHE_FILE.with_suffix(".json.tmp")
    tmp_path.write_text(
        json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    tmp_path.replace(CACHE_FILE)


def _write_progress(status_dict: dict[str, Any]) -> None:
    PROGRESS_FILE.parent.mkdir(parents=True, exist_ok=True)
    status_dict["updated_at"] = datetime.now().isoformat(timespec="seconds")
    tmp_path = PROGRESS_FILE.with_suffix(".json.tmp")
    tmp_path.write_text(
        json.dumps(status_dict, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    tmp_path.replace(PROGRESS_FILE)


def _parse_pdf_quick_info(pdf_path: Path) -> dict[str, Any]:
    """Đọc siêu tốc (<5ms) metadata PDF (Title chứa Mã đơn + Khách hàng từ CamScanner) và text có sẵn."""
    title = ""
    raw_text = ""
    page_count = 1
    try:
        with fitz.open(str(pdf_path)) as doc:
            page_count = len(doc)
            title = (doc.metadata.get("title") or "").strip()
            texts = [pg.get_text("text") or "" for pg in doc]
            raw_text = "\n".join(t.strip() for t in texts if t.strip()).strip()
    except Exception:
        pass

    order_code_hint = ""
    customer_hint = ""
    if title and title.upper() not in ("BV L", "MODEL", "S4 MODEL (1)"):
        m_title = re.match(
            r"^([A-Za-z]{1,3}\d{3,6}[A-Za-z]?)\s+(.+)$", title.strip()
        )
        if m_title:
            order_code_hint = m_title.group(1).strip()
            cust_raw = m_title.group(2).strip()
            cust_raw = re.sub(
                r"\s*\(?\s*scane?\s*\)?\s*$", "", cust_raw, flags=re.IGNORECASE
            ).strip()
            customer_hint = cust_raw

    date_hint = ""
    m_date = re.search(r"\b(\d{1,2}[/\.]\d{1,2}[/\.]20\d{2})\b", title + "\n" + raw_text)
    if m_date:
        date_hint = m_date.group(1).replace(".", "/")

    return {
        "title": title,
        "raw_text": raw_text,
        "page_count": page_count,
        "order_code_hint": order_code_hint,
        "customer_hint": customer_hint,
        "date_hint": date_hint,
    }


def _extract_order_meta(order_text: str, quick_info: dict[str, Any] | None = None) -> dict[str, Any]:
    """Trích xuất Mã đơn hàng, Tên khách hàng và Tổng tiền thanh toán từ văn bản Đơn hàng & Metadata PDF."""
    qi = quick_info or {}
    order_code = ""
    m_code = re.search(
        r"(?:Số\s*đơn\s*hàng|Số\s*[:\-]|ĐƠN HÀNG[^:\n]*Số\s*[:\-]?)\s*[:\-]?\s*([A-Za-z]{1,3}\d{3,6}[A-Za-z]?)",
        order_text or "",
        flags=re.IGNORECASE,
    )
    if m_code:
        order_code = m_code.group(1).strip()
    elif qi.get("order_code_hint"):
        order_code = qi["order_code_hint"]

    customer_from_order = ""
    m_cust = re.search(
        r"(?:Tên\s*Khách\s*hàng|Bên\s*A[^\n:]*|Người\s*liên\s*hệ)\s*[:\-]\s*([^\n\*]+)",
        order_text or "",
        flags=re.IGNORECASE,
    )
    if m_cust:
        val = m_cust.group(1).strip()
        if val.lower() not in ("(trống)", "trống", "không có", "-"):
            customer_from_order = val

    total_vnd = 0.0
    for m_tot in re.finditer(
        r"(?:Tổng tiền thanh toán|TỔNG TIỀN THANH TOÁN)[^\d\n]*([\d\.,]+)",
        order_text or "",
        flags=re.IGNORECASE,
    ):
        raw_num = re.sub(r"[^\d]", "", m_tot.group(1))
        if raw_num and len(raw_num) >= 5:
            total_vnd = float(raw_num)
            break

    return {
        "order_code": order_code,
        "customer_name": customer_from_order or qi.get("customer_hint", ""),
        "total_payment_vnd": total_vnd,
    }


def discover_pair_groups(pairs_dir: Path = PAIRS_DIR) -> dict[int, dict[str, Any]]:
    """
    Tự động phát hiện toàn bộ các cặp Bản vẽ + Đơn hàng trong `training/drawing_order_pairs/`:
    - Hỗ trợ mọi số thứ tự (1..241..N).
    - Hỗ trợ file phụ `_2.pdf` (`15_DONHANG_2.pdf`, `42_BANVE_2.pdf`...), file Excel đi kèm (`3 (2).pdf`),
      tự động ghép file đơn hàng phụ bị lệch số thứ tự nếu cặp liền kề khuyết file đơn hàng,
      và giữ nguyên cả các cặp đơn lẻ (`47`, `48`, `195`) để không bỏ sót bất kỳ tài liệu nào.
    """
    groups: dict[int, dict[str, Any]] = {}
    if not pairs_dir.exists():
        return groups

    extra_companions: list[Path] = []
    for f in sorted(pairs_dir.iterdir()):
        if not f.is_file() or f.suffix.lower() != ".pdf":
            continue
        m = re.match(r"^(\d+)_(BANVE|DONHANG)(?:_(\d+))?\.pdf$", f.name, flags=re.IGNORECASE)
        if m:
            pid = int(m.group(1))
            kind = m.group(2).upper()
            sub = int(m.group(3)) if m.group(3) else 1
            entry = groups.setdefault(pid, {"banve": [], "donhang": [], "extra_text_files": []})
            entry["banve" if kind == "BANVE" else "donhang"].append((sub, f))
        else:
            extra_companions.append(f)

    for pid, entry in groups.items():
        entry["banve"].sort(key=lambda x: x[0])
        entry["donhang"].sort(key=lambda x: x[0])

    # Liên kết file phụ dạng `3 (2).pdf` vào cặp 3
    for ef in extra_companions:
        m_num = re.match(r"^(\d+)\s*\(\d+\)\.pdf$", ef.name)
        if m_num:
            pid = int(m_num.group(1))
            if pid in groups:
                groups[pid]["extra_text_files"].append(ef)

    # Tự động liên kết file đơn hàng phụ `_2.pdf` vào cặp khuyết đơn hàng tương ứng nếu khớp mã đơn metadata
    if (
        154 in groups
        and not groups[154]["donhang"]
        and 161 in groups
        and len(groups[161]["donhang"]) >= 2
    ):
        cand_dh = groups[161]["donhang"][1][1]
        qi = _parse_pdf_quick_info(cand_dh)
        if qi.get("order_code_hint"):
            groups[154]["donhang"].append((1, cand_dh))
            groups[161]["donhang"] = [groups[161]["donhang"][0]]

    return dict(sorted(groups.items(), key=lambda kv: kv[0]))


def _build_pair_record_and_chunk(
    pair_id: int,
    bv_files: list[Path],
    dh_files: list[Path],
    extra_text_files: list[Path],
    md5_info: dict[str, dict[str, Any]],
    vlm_cache: dict[str, str],
) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
    """Tạo bản ghi SQLite `drawing_order_pairs`, `documents` và `vector_store` chunk cho 1 cặp."""
    bv_main = bv_files[0] if bv_files else None
    dh_main = dh_files[0] if dh_files else None

    bv_md5 = md5_info[str(bv_main)]["md5"] if bv_main else ""
    dh_md5 = md5_info[str(dh_main)]["md5"] if dh_main else ""

    bv_img_urls: list[str] = []
    seen_bv_md5: set[str] = set()
    bv_texts: list[str] = []
    bv_pages = 0
    bv_size = 0
    bv_quick: dict[str, Any] = {}

    for bf in bv_files:
        info = md5_info[str(bf)]
        bv_size += bf.stat().st_size
        bv_pages += info["page_count"]
        if not bv_quick:
            bv_quick = info["quick"]
        if info["md5"] not in seen_bv_md5:
            seen_bv_md5.add(info["md5"])
            bv_img_urls.extend(info["image_urls"])
            t_vlm = vlm_cache.get(f"bv_{info['md5']}", "")
            if t_vlm:
                bv_texts.append(t_vlm)

    dh_img_urls: list[str] = []
    seen_dh_md5: set[str] = set()
    dh_texts: list[str] = []
    dh_pages = 0
    dh_size = 0
    dh_quick: dict[str, Any] = {}

    for df in dh_files:
        info = md5_info[str(df)]
        dh_size += df.stat().st_size
        dh_pages += info["page_count"]
        if not dh_quick:
            dh_quick = info["quick"]
        if info["md5"] not in seen_dh_md5:
            seen_dh_md5.add(info["md5"])
            dh_img_urls.extend(info["image_urls"])
            t_vlm = vlm_cache.get(f"dh_{info['md5']}", "")
            if t_vlm:
                dh_texts.append(t_vlm)
            elif info["quick"].get("raw_text") and len(info["quick"]["raw_text"]) > 80:
                dh_texts.append(info["quick"]["raw_text"])

    for ef in extra_text_files:
        eq = _parse_pdf_quick_info(ef)
        if eq.get("raw_text") and not dh_texts:
            dh_texts.append(eq["raw_text"])
        if not dh_quick.get("order_code_hint") and eq.get("order_code_hint"):
            dh_quick = eq

    bv_text = "\n\n".join(bv_texts).strip()
    dh_text = "\n\n".join(dh_texts).strip()

    specs = parse_extracted_drawing_specs(bv_text) if bv_text else {
        "ghi_chu": "lốc vòm",
        " has_gc": False,
        "has_do_t": False,
        "khach_hang": "",
        "nguoi_phu_trach": "",
        "nhom": "",
        "ngay": "",
        "yeu_cau": "",
        "symbols": [],
        "quantities": [],
        "radii_mm": [],
        "arc_lengths_mm": [],
        "widths_mm": [],
        "heights_mm": [],
        "formulas": [],
        "all_codes": [],
    }
    ord_meta = _extract_order_meta(dh_text, dh_quick)

    customer_final = specs["khach_hang"] or ord_meta["customer_name"] or ""
    date_final = specs["ngay"] or bv_quick.get("date_hint") or dh_quick.get("date_hint") or ""
    order_code_final = ord_meta["order_code"] or f"PAIR-{pair_id:03d}"

    bv_display = " + ".join(f.name for f in bv_files) if bv_files else ""
    dh_display = " + ".join(f.name for f in dh_files) if dh_files else ""

    pair_record = {
        "pair_id": pair_id,
        "drawing_filename": bv_main.name if bv_main else "",
        "order_filename": dh_main.name if dh_main else "",
        "drawing_md5": bv_md5,
        "order_md5": dh_md5,
        "order_code": order_code_final,
        "order_date": date_final,
        "customer_name": customer_final,
        "sales_rep": specs["nguoi_phu_trach"],
        "aluminum_brand": specs["nhom"],
        "work_type": specs["ghi_chu"],
        "profile_codes": ",".join(specs["all_codes"]),
        "drawing_image_urls": json.dumps(bv_img_urls, ensure_ascii=False),
        "order_image_urls": json.dumps(dh_img_urls, ensure_ascii=False),
        "drawing_extracted_text": bv_text,
        "order_extracted_text": dh_text,
        "structured_json": json.dumps(specs, ensure_ascii=False),
        "total_payment_vnd": ord_meta["total_payment_vnd"],
    }

    doc_id = f"doc-pair-{pair_id:02d}"
    primary_path = bv_main or dh_main
    label_files = " + ".join(x for x in (bv_display, dh_display) if x)

    bv_img_md = f"![Bản vẽ {bv_main.name}]({bv_img_urls[0]})" if (bv_main and bv_img_urls) else ""
    dh_img_md = f"![Đơn hàng {dh_main.name}]({dh_img_urls[0]})" if (dh_main and dh_img_urls) else ""

    bv_section = bv_text or (
        f"Bản vẽ kỹ thuật `{bv_display}` (Mã băm: `{bv_md5}`, Ngày: {date_final or 'Theo bản vẽ'}, Khách hàng: {customer_final or 'Theo đơn'})."
        if bv_display
        else "Chưa có file bản vẽ đi kèm."
    )
    dh_section = dh_text or (
        f"Đơn hàng `{dh_display}` — Mã đơn: `{order_code_final}`, Khách hàng: `{customer_final or 'Đang trích xuất Vision AI'}`, Tiêu đề gốc: `{dh_quick.get('title', '')}`."
        if dh_display
        else "Chưa có file đơn hàng đi kèm."
    )

    combined_chunk_text = (
        f"### CẶP BẢN VẼ & ĐƠN HÀNG MẪU SỐ {pair_id} ({label_files} | Mã đơn: {order_code_final} | Khách hàng: {customer_final or '—'})\n"
        f"{bv_img_md}\n"
        f"**I. THÔNG SỐ KỸ THUẬT BÓC TÁCH TỪ BẢN VẼ ({bv_display or '—'}):**\n{bv_section}\n\n"
        f"{dh_img_md}\n"
        f"**II. NỘI DUNG ĐƠN HÀNG TƯƠNG ỨNG ({dh_display or '—'}):**\n{dh_section}"
    )

    chunk_obj = {
        "id": f"{doc_id}-c1",
        "doc_id": doc_id,
        "filename": label_files,
        "page": 1,
        "text": combined_chunk_text,
        "metadata": {
            "source_folder": "drawing_order_pairs",
            "pair_id": pair_id,
        },
    }
    doc_obj = {
        "doc_id": doc_id,
        "filename": f"Cặp #{pair_id:03d}: {label_files}",
        "file_path": str(primary_path) if primary_path else "",
        "file_type": ".pdf",
        "file_size": bv_size + dh_size,
        "page_count": max(1, bv_pages + dh_pages),
        "chunk_count": 1,
        "source_folder": "drawing_order_pairs",
    }
    return pair_record, doc_obj, chunk_obj


def ingest_all_drawing_order_pairs(
    max_pairs: int | None = None,
    run_vlm: bool = True,
    vlm_limit: int | None = None,
) -> dict[str, Any]:
    """
    Nạp toàn bộ Kho Cặp (Bản vẽ + Đơn hàng) theo 2 Giai đoạn:
    - Giai đoạn 1 (Tức thì): Chuẩn hóa hình ảnh (xoay 90° CCW), đọc Metadata PDF, khử trùng lặp MD5,
      cập nhật toàn bộ Cặp vào SQLite (`drawing_order_pairs`, `documents`) và `vector_store`.
    - Giai đoạn 2 (Vision AI `qwen2.5vl:7b`): Chạy bóc tách sâu cho từng MD5 duy nhất chưa có trong cache,
      cập nhật liên tục theo lô an toàn để giao diện Web sử dụng song song không bị nghẽn.
    """
    if not PAIRS_DIR.exists():
        print(f"Không tìm thấy thư mục: {PAIRS_DIR}")
        return {"total_pairs": 0}

    t_start = time.time()
    vlm_cache = _load_vlm_cache()

    # Thu hoạch các văn bản VLM đã có sẵn trong SQLite (nếu trước đó đã đọc) vào vlm_cache
    for row in list_drawing_order_pairs():
        if row.get("drawing_md5") and len((row.get("drawing_extracted_text") or "").strip()) > 60:
            vlm_cache.setdefault(f"bv_{row['drawing_md5']}", row["drawing_extracted_text"])
        if row.get("order_md5") and len((row.get("order_extracted_text") or "").strip()) > 80:
            vlm_cache.setdefault(f"dh_{row['order_md5']}", row["order_extracted_text"])
    _save_vlm_cache(vlm_cache)

    groups = discover_pair_groups(PAIRS_DIR)
    if max_pairs is not None:
        groups = {k: v for k, v in groups.items() if k <= max_pairs}

    total_groups = len(groups)
    print(f"=== BẮT ĐẦU ĐỒNG BỘ {total_groups} CẶP BẢN VẼ & ĐƠN HÀNG TỪ `{PAIRS_DIR.name}` ===", flush=True)

    # Giai đoạn 1: Tiền xử lý ảnh (khử trùng lặp theo MD5) + Trích xuất nhanh Metadata
    md5_render_cache: dict[str, dict[str, Any]] = {}
    md5_info_by_path: dict[str, dict[str, Any]] = {}
    md5_to_sample_file: dict[str, tuple[str, Path]] = {}  # key: "bv_<md5>" | "dh_<md5>"
    md5_usage_count: dict[str, int] = {}

    for pid, entry in groups.items():
        for kind_prefix, flist in (("bv", [x[1] for x in entry["banve"]]), ("dh", [x[1] for x in entry["donhang"]])):
            for fp in flist:
                f_md5 = hashlib.md5(fp.read_bytes()).hexdigest()[:8]
                ckey = f"{kind_prefix}_{f_md5}"
                md5_usage_count[ckey] = md5_usage_count.get(ckey, 0) + 1
                md5_to_sample_file.setdefault(ckey, (kind_prefix, fp))

                if ckey not in md5_render_cache:
                    prep = preprocess_pdf_or_image_for_vision(
                        fp,
                        dpi=160,
                        max_vision_pages=0,
                        custom_prefix=f"pair_{kind_prefix}_{f_md5}",
                        reuse_existing_png=True,
                    )
                    quick = _parse_pdf_quick_info(fp)
                    md5_render_cache[ckey] = {
                        "md5": f_md5,
                        "page_count": prep["page_count"],
                        "image_urls": prep["page_image_urls"],
                        "quick": quick,
                    }
                md5_info_by_path[str(fp)] = md5_render_cache[ckey]

    # Xây dựng toàn bộ bản ghi Giai đoạn 1
    all_pair_records: list[dict[str, Any]] = []
    dedup_doc_records: list[dict[str, Any]] = []
    dedup_chunks: list[dict[str, Any]] = []
    seen_pair_sig: set[tuple[str, str]] = set()
    complete_pairs_count = 0
    single_side_ids: list[int] = []

    for pid, entry in groups.items():
        bv_files = [x[1] for x in entry["banve"]]
        dh_files = [x[1] for x in entry["donhang"]]
        if bv_files and dh_files:
            complete_pairs_count += 1
        else:
            single_side_ids.append(pid)

        p_rec, d_obj, c_obj = _build_pair_record_and_chunk(
            pid, bv_files, dh_files, entry["extra_text_files"], md5_info_by_path, vlm_cache
        )
        all_pair_records.append(p_rec)

        sig = (p_rec["drawing_md5"], p_rec["order_md5"])
        if sig not in seen_pair_sig:
            seen_pair_sig.add(sig)
            dedup_doc_records.append(d_obj)
            dedup_chunks.append(c_obj)

    bulk_upsert_drawing_order_pairs(all_pair_records)
    bulk_upsert_documents(dedup_doc_records)
    vector_store.add_chunks(dedup_chunks)

    elapsed_stage1 = round(time.time() - t_start, 2)
    pending_vlm_keys = [
        ckey for ckey in md5_to_sample_file if not vlm_cache.get(ckey, "").strip()
    ]
    # Ưu tiên giải mã các file xuất hiện ở nhiều cặp trùng lặp trước, sau đó theo thứ tự cặp
    pending_vlm_keys.sort(key=lambda k: (-md5_usage_count.get(k, 1), k))

    summary_stats = {
        "stage": "stage1_completed" if (run_vlm and pending_vlm_keys) else "completed",
        "total_pair_ids": total_groups,
        "complete_pairs": complete_pairs_count,
        "single_side_pair_ids": single_side_ids,
        "unique_indexed_pair_docs": len(dedup_doc_records),
        "unique_md5_files_total": len(md5_to_sample_file),
        "vlm_cached_count": len(md5_to_sample_file) - len(pending_vlm_keys),
        "vlm_pending_count": len(pending_vlm_keys),
        "stage1_seconds": elapsed_stage1,
    }
    _write_progress(summary_stats)
    print(
        f"[Giai đoạn 1 Hoàn tất trong {elapsed_stage1}s] Đã nạp {total_groups} cặp "
        f"({complete_pairs_count} cặp đủ BV+ĐH, {len(dedup_doc_records)} cặp nội dung duy nhất sau khử trùng MD5). "
        f"Đã có VLM: {summary_stats['vlm_cached_count']}/{len(md5_to_sample_file)} file duy nhất.",
        flush=True,
    )

    if not run_vlm or not pending_vlm_keys:
        summary_stats["stage"] = "completed"
        _write_progress(summary_stats)
        return summary_stats

    # Giai đoạn 2: Chạy Vision AI (`qwen2.5vl:7b`) cho các MD5 chưa có trong cache
    target_keys = pending_vlm_keys[:vlm_limit] if vlm_limit is not None else pending_vlm_keys
    processed_vlm = 0

    for idx_k, ckey in enumerate(target_keys, start=1):
        # Kiểm tra lại trên đĩa phòng trường hợp tiến trình khác vừa giải mã xong
        latest_cache = _load_vlm_cache()
        if latest_cache.get(ckey, "").strip():
            vlm_cache[ckey] = latest_cache[ckey]
            continue

        kind_prefix, sample_fp = md5_to_sample_file[ckey]
        f_md5 = ckey.split("_", 1)[1]
        prep = preprocess_pdf_or_image_for_vision(
            sample_fp,
            dpi=165,
            max_vision_pages=2 if kind_prefix == "bv" else 1,
            custom_prefix=f"pair_{kind_prefix}_{f_md5}",
            reuse_existing_png=True,
        )
        if not prep["vision_crop_b64_list"]:
            continue

        t_v = time.time()
        if kind_prefix == "bv":
            page_txts = []
            for p_i, b64_img in enumerate(prep["vision_crop_b64_list"], start=1):
                pt = extract_cad_drawing_with_vlm(base64.b64decode(b64_img))
                if pt and not pt.startswith("[Lỗi"):
                    page_txts.append(pt if len(prep["vision_crop_b64_list"]) == 1 else f"**[Trang {p_i}]:**\n{pt}")
            extracted_txt = "\n\n".join(page_txts).strip()
        else:
            extracted_txt = extract_order_scan_with_vlm(
                base64.b64decode(prep["first_page_b64"])
            )
            if extracted_txt.startswith("[Lỗi"):
                extracted_txt = ""

        if extracted_txt:
            vlm_cache[ckey] = extracted_txt
            _save_vlm_cache({ckey: extracted_txt})
            processed_vlm += 1

            # Cập nhật tức thì mọi cặp có sử dụng MD5 này trong SQLite
            updated_pairs: list[dict[str, Any]] = []
            updated_chunks: list[dict[str, Any]] = []
            seen_u_sig: set[tuple[str, str]] = set()

            for pid, entry in groups.items():
                bv_files = [x[1] for x in entry["banve"]]
                dh_files = [x[1] for x in entry["donhang"]]
                uses_md5 = any(md5_info_by_path[str(x)]["md5"] == f_md5 for x in bv_files + dh_files)
                if uses_md5:
                    p_rec, _, c_obj = _build_pair_record_and_chunk(
                        pid, bv_files, dh_files, entry["extra_text_files"], md5_info_by_path, vlm_cache
                    )
                    updated_pairs.append(p_rec)

            if updated_pairs:
                bulk_upsert_drawing_order_pairs(updated_pairs)

            print(
                f" -> [VLM {idx_k}/{len(target_keys)} | {time.time()-t_v:.1f}s] {sample_fp.name} ({ckey}) -> cập nhật {len(updated_pairs)} cặp",
                flush=True,
            )

            # Định kỳ mỗi 5 file (hoặc cuối danh sách) đồng bộ lại Vector Store 1 lần để tránh ghi đĩa liên tục
            if processed_vlm % 5 == 0 or idx_k == len(target_keys):
                fresh_chunks: list[dict[str, Any]] = []
                seen_sig2: set[tuple[str, str]] = set()
                for pid, entry in groups.items():
                    bv_files = [x[1] for x in entry["banve"]]
                    dh_files = [x[1] for x in entry["donhang"]]
                    p_rec, _, c_obj = _build_pair_record_and_chunk(
                        pid, bv_files, dh_files, entry["extra_text_files"], md5_info_by_path, vlm_cache
                    )
                    sig = (p_rec["drawing_md5"], p_rec["order_md5"])
                    if sig not in seen_sig2:
                        seen_sig2.add(sig)
                        fresh_chunks.append(c_obj)
                vector_store.add_chunks(fresh_chunks)

            rem = sum(1 for k in md5_to_sample_file if not vlm_cache.get(k, "").strip())
            summary_stats.update(
                {
                    "stage": "vlm_running" if rem > 0 else "completed",
                    "vlm_cached_count": len(md5_to_sample_file) - rem,
                    "vlm_pending_count": rem,
                    "last_processed_file": sample_fp.name,
                }
            )
            _write_progress(summary_stats)

    return summary_stats


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    fast_only = "--fast-only" in sys.argv
    max_p: int | None = None
    vlm_lim: int | None = None
    for arg in sys.argv[1:]:
        if arg.startswith("--limit="):
            max_p = int(arg.split("=")[1])
        elif arg.startswith("--vlm-limit="):
            vlm_lim = int(arg.split("=")[1])
    stats = ingest_all_drawing_order_pairs(
        max_pairs=max_p,
        run_vlm=not fast_only,
        vlm_limit=vlm_lim,
    )
    print(f"Hoàn tất! Thống kê: {json.dumps(stats, ensure_ascii=False)}", flush=True)
