"""
Quản lý Cơ sở dữ liệu lưu trữ Lịch sử Chat & Danh mục Tài liệu.
Sử dụng SQLite tích hợp sẵn (lưu tại ./data/bosol_ai.db) để chạy ngay lập tức
mà không cần cài đặt dịch vụ ngoài, đồng thời sẵn sàng nâng cấp lên PostgreSQL.
"""

import json
import sqlite3
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any
from app.config import BASE_DIR

DB_FILE: Path = BASE_DIR / "data" / "bosol_ai.db"
DB_FILE.parent.mkdir(parents=True, exist_ok=True)


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_FILE), timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    return conn


def init_db() -> None:
    """Khởi tạo các bảng dữ liệu nếu chưa tồn tại."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS chat_sessions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                model TEXT DEFAULT 'qwen3.8:27b',
                mode TEXT DEFAULT 'default',
                system_prompt TEXT DEFAULT '',
                pinned INTEGER DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                attachments_json TEXT DEFAULT '[]',
                citations_json TEXT DEFAULT '[]',
                created_at TEXT NOT NULL,
                FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                file_path TEXT NOT NULL,
                file_type TEXT NOT NULL,
                file_size INTEGER DEFAULT 0,
                page_count INTEGER DEFAULT 1,
                chunk_count INTEGER DEFAULT 0,
                source_folder TEXT DEFAULT 'uploads',
                status TEXT DEFAULT 'indexed',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS catalog_products (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                norm_code TEXT NOT NULL,
                brand TEXT NOT NULL,
                series_system TEXT DEFAULT '',
                profile_category TEXT DEFAULT '',
                name TEXT DEFAULT '',
                color TEXT DEFAULT '',
                dimensions_raw TEXT DEFAULT '',
                width_mm REAL DEFAULT 0.0,
                height_mm REAL DEFAULT 0.0,
                thickness_mm REAL DEFAULT 0.0,
                weight_kg_m REAL DEFAULT 0.0,
                image_url TEXT DEFAULT '',
                source_file TEXT DEFAULT '',
                source_page INTEGER DEFAULT 1,
                doc_id TEXT DEFAULT ''
            );

            CREATE INDEX IF NOT EXISTS idx_cat_norm_code ON catalog_products(norm_code);
            CREATE INDEX IF NOT EXISTS idx_cat_brand ON catalog_products(brand);
            CREATE INDEX IF NOT EXISTS idx_cat_category ON catalog_products(profile_category);
            CREATE INDEX IF NOT EXISTS idx_cat_series ON catalog_products(series_system);
            CREATE INDEX IF NOT EXISTS idx_cat_weight ON catalog_products(weight_kg_m);

            CREATE TABLE IF NOT EXISTS inventory_stock (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL,
                norm_code TEXT NOT NULL,
                brand TEXT NOT NULL,
                item_name TEXT DEFAULT '',
                series_system TEXT DEFAULT '',
                quantity_bars REAL DEFAULT 0.0,
                bar_length_m REAL DEFAULT 6.0,
                weight_kg REAL DEFAULT 0.0,
                min_stock_bars REAL DEFAULT 10.0,
                warehouse_location TEXT DEFAULT '',
                unit_cost_vnd REAL DEFAULT 0.0,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS supplier_imports (
                id TEXT PRIMARY KEY,
                import_code TEXT NOT NULL,
                supplier_name TEXT NOT NULL,
                brand TEXT NOT NULL,
                code TEXT NOT NULL,
                norm_code TEXT NOT NULL,
                quantity_bars REAL DEFAULT 0.0,
                weight_kg REAL DEFAULT 0.0,
                unit_price_vnd REAL DEFAULT 0.0,
                total_amount_vnd REAL DEFAULT 0.0,
                lead_time_days INTEGER DEFAULT 0,
                status TEXT DEFAULT 'completed',
                import_date TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS order_ledger (
                order_code TEXT PRIMARY KEY,
                order_date TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                contact_person TEXT DEFAULT '',
                phone TEXT DEFAULT '',
                address TEXT DEFAULT '',
                tax_id TEXT DEFAULT '',
                sales_rep TEXT DEFAULT '',
                aluminum_brand_system TEXT DEFAULT '',
                bending_sets REAL DEFAULT 0.0,
                bending_meters REAL DEFAULT 0.0,
                bending_labor_vnd REAL DEFAULT 0.0,
                material_bars REAL DEFAULT 0.0,
                material_weight_kg REAL DEFAULT 0.0,
                material_cost_vnd REAL DEFAULT 0.0,
                assembly_sets REAL DEFAULT 0.0,
                assembly_m2 REAL DEFAULT 0.0,
                assembly_labor_vnd REAL DEFAULT 0.0,
                subtotal_vnd REAL DEFAULT 0.0,
                vat_vnd REAL DEFAULT 0.0,
                total_payment_vnd REAL DEFAULT 0.0,
                materials_json TEXT DEFAULT '[]',
                source_file TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS drawing_order_pairs (
                pair_id INTEGER PRIMARY KEY,
                drawing_filename TEXT NOT NULL,
                order_filename TEXT NOT NULL,
                drawing_md5 TEXT DEFAULT '',
                order_md5 TEXT DEFAULT '',
                order_code TEXT DEFAULT '',
                order_date TEXT DEFAULT '',
                customer_name TEXT DEFAULT '',
                sales_rep TEXT DEFAULT '',
                aluminum_brand TEXT DEFAULT '',
                work_type TEXT DEFAULT '',
                profile_codes TEXT DEFAULT '',
                drawing_image_urls TEXT DEFAULT '[]',
                order_image_urls TEXT DEFAULT '[]',
                drawing_extracted_text TEXT DEFAULT '',
                order_extracted_text TEXT DEFAULT '',
                structured_json TEXT DEFAULT '{}',
                total_payment_vnd REAL DEFAULT 0.0
            );

            CREATE INDEX IF NOT EXISTS idx_dop_drawing_md5 ON drawing_order_pairs(drawing_md5);
            CREATE INDEX IF NOT EXISTS idx_dop_codes ON drawing_order_pairs(profile_codes);
            """
        )
        conn.commit()
    _seed_verified_orders_from_pdf_test()


def load_private_seed_data() -> dict[str, Any]:
    """Đọc dữ liệu mẫu nội bộ từ vùng lưu trữ local `data/private_seed_data.json` (đã ẩn hoàn toàn khỏi Git)."""
    seed_file = BASE_DIR / "data" / "private_seed_data.json"
    if not seed_file.exists():
        return {}
    try:
        return json.loads(seed_file.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _seed_verified_orders_from_pdf_test() -> None:
    """Nạp dữ liệu đơn hàng nội bộ từ file local `data/private_seed_data.json` (nếu có trên máy local)."""
    verified_orders = load_private_seed_data().get("verified_orders", [])
    if not verified_orders:
        return
    with get_connection() as conn:
        conn.executemany(
            """
            INSERT OR REPLACE INTO order_ledger (
                order_code, order_date, customer_name, contact_person, phone, address, tax_id,
                sales_rep, aluminum_brand_system, bending_sets, bending_meters, bending_labor_vnd,
                material_bars, material_weight_kg, material_cost_vnd, assembly_sets, assembly_m2,
                assembly_labor_vnd, subtotal_vnd, vat_vnd, total_payment_vnd, materials_json, source_file
            ) VALUES (
                :order_code, :order_date, :customer_name, :contact_person, :phone, :address, :tax_id,
                :sales_rep, :aluminum_brand_system, :bending_sets, :bending_meters, :bending_labor_vnd,
                :material_bars, :material_weight_kg, :material_cost_vnd, :assembly_sets, :assembly_m2,
                :assembly_labor_vnd, :subtotal_vnd, :vat_vnd, :total_payment_vnd, :materials_json, :source_file
            )
            """,
            verified_orders,
        )
        conn.commit()


# ============================================================
# THAO TÁC VỚI PHIÊN CHAT (SESSIONS) & TIN NHẮN (MESSAGES)
# ============================================================

def create_session(
    title: str = "New Chat",
    model: str = "qwen3.8:27b",
    mode: str = "default",
    system_prompt: str = "",
) -> dict[str, Any]:
    now = datetime.now().isoformat(timespec="seconds")
    session_id = f"sess-{uuid.uuid4().hex[:12]}"
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO chat_sessions (id, title, model, mode, system_prompt, pinned, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, 0, ?, ?)
            """,
            (session_id, title, model, mode, system_prompt, now, now),
        )
        conn.commit()
    return get_session(session_id) or {}


def list_sessions(search_query: str = "") -> list[dict[str, Any]]:
    with get_connection() as conn:
        if search_query.strip():
            q = f"%{search_query.strip()}%"
            rows = conn.execute(
                """
                SELECT DISTINCT s.*
                FROM chat_sessions s
                LEFT JOIN chat_messages m ON s.id = m.session_id
                WHERE s.title LIKE ? OR m.content LIKE ?
                ORDER BY s.pinned DESC, s.updated_at DESC
                """,
                (q, q),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM chat_sessions ORDER BY pinned DESC, updated_at DESC"
            ).fetchall()
        return [dict(r) for r in rows]


def get_session(session_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM chat_sessions WHERE id = ?", (session_id,)
        ).fetchone()
        if not row:
            return None
        session_dict = dict(row)
        msg_rows = conn.execute(
            "SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC",
            (session_id,),
        ).fetchall()
        messages = []
        for m in msg_rows:
            md = dict(m)
            md["attachments"] = json.loads(md.pop("attachments_json", "[]") or "[]")
            md["citations"] = json.loads(md.pop("citations_json", "[]") or "[]")
            messages.append(md)
        session_dict["messages"] = messages
        return session_dict


def update_session(
    session_id: str,
    title: str | None = None,
    system_prompt: str | None = None,
    pinned: bool | None = None,
    model: str | None = None,
    mode: str | None = None,
) -> dict[str, Any] | None:
    now = datetime.now().isoformat(timespec="seconds")
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM chat_sessions WHERE id = ?", (session_id,)
        ).fetchone()
        if not row:
            return None
        cur = dict(row)
        new_title = title if title is not None else cur["title"]
        new_prompt = system_prompt if system_prompt is not None else cur["system_prompt"]
        new_pinned = (1 if pinned else 0) if pinned is not None else cur["pinned"]
        new_model = model if model is not None else cur["model"]
        new_mode = mode if mode is not None else cur["mode"]
        conn.execute(
            """
            UPDATE chat_sessions
            SET title = ?, system_prompt = ?, pinned = ?, model = ?, mode = ?, updated_at = ?
            WHERE id = ?
            """,
            (new_title, new_prompt, new_pinned, new_model, new_mode, now, session_id),
        )
        conn.commit()
    return get_session(session_id)


def delete_session(session_id: str) -> bool:
    with get_connection() as conn:
        conn.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))
        cur = conn.execute("DELETE FROM chat_sessions WHERE id = ?", (session_id,))
        conn.commit()
        return cur.rowcount > 0


def add_message(
    session_id: str,
    role: str,
    content: str,
    attachments: list[dict[str, Any]] | None = None,
    citations: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    now = datetime.now().isoformat(timespec="seconds")
    msg_id = f"msg-{uuid.uuid4().hex[:12]}"
    att_json = json.dumps(attachments or [], ensure_ascii=False)
    cit_json = json.dumps(citations or [], ensure_ascii=False)
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO chat_messages (id, session_id, role, content, attachments_json, citations_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (msg_id, session_id, role, content, att_json, cit_json, now),
        )
        conn.execute(
            "UPDATE chat_sessions SET updated_at = ? WHERE id = ?", (now, session_id)
        )
        conn.commit()
    return {
        "id": msg_id,
        "session_id": session_id,
        "role": role,
        "content": content,
        "attachments": attachments or [],
        "citations": citations or [],
        "created_at": now,
    }


def delete_last_assistant_message(session_id: str) -> bool:
    """Xóa câu trả lời cuối cùng của AI trong phiên chat để phục vụ tính năng Regenerate (Tạo lại)."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id FROM chat_messages
            WHERE session_id = ? AND role = 'assistant'
            ORDER BY created_at DESC LIMIT 1
            """,
            (session_id,),
        ).fetchone()
        if not row:
            return False
        conn.execute("DELETE FROM chat_messages WHERE id = ?", (row["id"],))
        conn.commit()
        return True


# ============================================================
# THAO TÁC VỚI TÀI LIỆU TRI THỨC (DOCUMENTS / CATALOG)
# ============================================================

def upsert_document(
    doc_id: str,
    filename: str,
    file_path: str,
    file_type: str,
    file_size: int,
    page_count: int,
    chunk_count: int,
    source_folder: str = "uploads",
) -> dict[str, Any]:
    now = datetime.now().isoformat(timespec="seconds")
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO documents
            (id, filename, file_path, file_type, file_size, page_count, chunk_count, source_folder, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'indexed', ?)
            """,
            (
                doc_id,
                filename,
                file_path,
                file_type,
                file_size,
                page_count,
                chunk_count,
                source_folder,
                now,
            ),
        )
        conn.commit()
    return {
        "id": doc_id,
        "filename": filename,
        "file_path": file_path,
        "file_type": file_type,
        "file_size": file_size,
        "page_count": page_count,
        "chunk_count": chunk_count,
        "source_folder": source_folder,
        "status": "indexed",
        "created_at": now,
    }


def list_documents() -> list[dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM documents ORDER BY created_at DESC"
        ).fetchall()
        return [dict(r) for r in rows]


def delete_document_record(doc_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM documents WHERE id = ?", (doc_id,)
        ).fetchone()
        if not row:
            return None
        doc = dict(row)
        conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
        conn.execute("DELETE FROM catalog_products WHERE doc_id = ?", (doc_id,))
        conn.commit()
        return doc


# ============================================================
# THAO TÁC VỚI BẢNG HÀNG HÓA CẤU TRÚC (CATALOG_PRODUCTS)
# ============================================================

def bulk_replace_catalog_products(items: list[dict[str, Any]]) -> int:
    """Lưu danh sách hàng hóa đã chuẩn hóa thông số kỹ thuật vào bảng catalog_products."""
    with get_connection() as conn:
        conn.execute("DELETE FROM catalog_products")
        conn.executemany(
            """
            INSERT OR REPLACE INTO catalog_products (
                id, code, norm_code, brand, series_system, profile_category,
                name, color, dimensions_raw, width_mm, height_mm, thickness_mm,
                weight_kg_m, image_url, source_file, source_page, doc_id
            ) VALUES (
                :id, :code, :norm_code, :brand, :series_system, :profile_category,
                :name, :color, :dimensions_raw, :width_mm, :height_mm, :thickness_mm,
                :weight_kg_m, :image_url, :source_file, :source_page, :doc_id
            )
            """,
            items,
        )
        conn.commit()
    return len(items)


def count_catalog_products() -> int:
    with get_connection() as conn:
        row = conn.execute("SELECT COUNT(*) AS cnt FROM catalog_products").fetchone()
        return int(row["cnt"]) if row else 0


def upsert_drawing_order_pair(item: dict[str, Any]) -> None:
    """Lưu hoặc cập nhật 1 cặp Bản vẽ + Đơn hàng vào bảng drawing_order_pairs."""
    bulk_upsert_drawing_order_pairs([item])


def bulk_upsert_drawing_order_pairs(items: list[dict[str, Any]]) -> int:
    """Lưu hoặc cập nhật hàng loạt cặp Bản vẽ + Đơn hàng trong 1 transaction."""
    if not items:
        return 0
    with get_connection() as conn:
        conn.executemany(
            """
            INSERT OR REPLACE INTO drawing_order_pairs (
                pair_id, drawing_filename, order_filename, drawing_md5, order_md5,
                order_code, order_date, customer_name, sales_rep, aluminum_brand,
                work_type, profile_codes, drawing_image_urls, order_image_urls,
                drawing_extracted_text, order_extracted_text, structured_json, total_payment_vnd
            ) VALUES (
                :pair_id, :drawing_filename, :order_filename, :drawing_md5, :order_md5,
                :order_code, :order_date, :customer_name, :sales_rep, :aluminum_brand,
                :work_type, :profile_codes, :drawing_image_urls, :order_image_urls,
                :drawing_extracted_text, :order_extracted_text, :structured_json, :total_payment_vnd
            )
            """,
            items,
        )
        conn.commit()
    return len(items)


def bulk_upsert_documents(items: list[dict[str, Any]]) -> int:
    """Lưu hoặc cập nhật hàng loạt bản ghi tài liệu trong 1 transaction."""
    if not items:
        return 0
    now = datetime.now().isoformat(timespec="seconds")
    rows = [
        (
            it["doc_id"],
            it["filename"],
            it["file_path"],
            it.get("file_type", ".pdf"),
            it.get("file_size", 0),
            it.get("page_count", 1),
            it.get("chunk_count", 1),
            it.get("source_folder", "drawing_order_pairs"),
            now,
        )
        for it in items
    ]
    with get_connection() as conn:
        conn.executemany(
            """
            INSERT OR REPLACE INTO documents
            (id, filename, file_path, file_type, file_size, page_count, chunk_count, source_folder, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'indexed', ?)
            """,
            rows,
        )
        conn.commit()
    return len(rows)


def list_drawing_order_pairs() -> list[dict[str, Any]]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM drawing_order_pairs ORDER BY pair_id ASC"
        ).fetchall()
        return [dict(r) for r in rows]


# Tự động khởi tạo DB khi nạp module
init_db()

