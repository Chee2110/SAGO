"""
Xóa toàn bộ dữ liệu nghiệp vụ cũ trong PostgreSQL (GIỮ LẠI roles & users)
và nạp toàn bộ 23 file Excel từ c:\\Users\\Admin\\Desktop\\SAGO\\HANG_HOA:
- Trích xuất 4.196 ảnh nhúng trong xl/media/ (theo đúng tọa độ dòng XML) -> frontend/public/uploads/products/
- Gộp các dòng trùng Mã hàng hóa thành 1 MasterItem + nhiều ProductVariant (giữ riêng màu, giá bán, giá nhập, 6 giá khoán, ĐVT, tồn kho, ảnh từng màu).
- Tự động tách Thương hiệu từ cột Tên loại hàng.
"""

from __future__ import annotations

import glob
import hashlib
import json
import os
import re
import uuid
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path
from typing import Any

import openpyxl
import psycopg2
from psycopg2.extras import execute_values

ROOT_DIR = Path(__file__).resolve().parents[2]
HANG_HOA_DIR = ROOT_DIR / "HANG_HOA"
IMG_OUT_DIR = ROOT_DIR / "frontend" / "public" / "uploads" / "products"
ENV_FILE = ROOT_DIR / "backend" / ".env"

TRUNCATE_TABLES = [
    "pod_records",
    "trip_stops",
    "trips",
    "order_cost_estimations",
    "order_items",
    "orders",
    "customers",
    "product_inbound_lines",
    "product_inbound_receipts",
    "product_variants",
    "inventory_items",
    "master_items",
    "product_types",
    "product_groups",
    "product_brands",
    "product_categories",
    "bom_items",
    "technical_drawings",
    "manufacturing_orders",
    "machines",
    "purchase_orders",
    "purchase_requests",
    "suppliers",
    "quality_inspections",
    "rma_requests",
    "notifications",
    "audit_logs",
    "price_list_rules",
    "cost_estimation_templates",
    "company_settings",
]


def load_database_url() -> str:
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("DATABASE_URL="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                # Remove Prisma ?schema=public query param for psycopg2
                val = re.sub(r"\?schema=[^&]+", "", val)
                return val
    return os.getenv(
        "DATABASE_URL", "postgresql://sago_admin:sago_password_2026@localhost:5434/sago_db"
    )


def norm_space(val: Any) -> str:
    if val is None:
        return ""
    return " ".join(str(val).replace("\r", " ").replace("\n", " ").split()).strip()


def to_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).strip().replace(",", "").replace(" ", "")
    try:
        return float(s)
    except Exception:
        return default


def detect_brand(type_code: str, type_name: str) -> tuple[str, str, str]:
    """Tự động tách Thương hiệu (code, name, origin) từ Mã/Tên loại hàng."""
    tc = (type_code or "").upper()
    tn = (type_name or "").lower()

    if "kinlong" in tn or tc == "DAPKKL":
        return ("KINLONG", "Kinlong", "Trung Quốc")
    if "cmech" in tn or tc == "DAPKCM":
        return ("CMECH", "Cmech", "Mỹ / Quốc tế")
    if "daishin" in tn or tc == "DAPKDS":
        return ("DAISHIN", "Daishin", "Nhật Bản")
    if "karito" in tn or tc.startswith("KARI") or tc in ("DAKRT1", "DAKRT2", "DAKRTC", "DAPK", "PKKRT"):
        return ("KARITO", "Karito", "Việt Nam / Công nghệ Đức")
    if "xingfa" in tn or tc in ("DAXF55", "DAXF55TT", "DAXF55V", "DAXF93", "UK55", "UK93", "UL55"):
        return ("XINGFA", "Xingfa", "Quảng Đông / Việt Nam")
    if "châu âu" in tn or "r65" in tc or tc in ("DAR65", "DAR65TT", "DAR65V", "GCCH65", "GCH65", "UK65", "UL65"):
        return ("EURO65", "Hệ Châu Âu (R65)", "Châu Âu")
    if "slim" in tn or tc in ("DAPKSL", "DASL", "PKSL", "UKSL", "ULSL", "CSL"):
        return ("SLIM", "Hệ Nhôm Slim", "Việt Nam")
    if "an phú" in tn or tc in ("CSL", "CTL", "CTQ", "APAL", "APFE", "APINOX"):
        return ("ANPHU", "An Phú", "Việt Nam")
    if "gia công" in tn or "uốn" in tn or "thủy lực" in tn or "trượt quay" in tn or "phào" in tn or "mặt dựng" in tn:
        return ("ANPHU_GC", "Xưởng Gia công An Phú", "Việt Nam")
    return ("KHAC", "Thương hiệu khác", "Việt Nam")


def map_enum_category(cat_code: str, type_code: str) -> str:
    cc = (cat_code or "").upper()
    tc = (type_code or "").upper()
    if tc == "APAL":
        return "ALUMINUM_PROFILE"
    if tc in ("APFE", "APINOX"):
        return "STEEL_PLATE"
    if "PK" in tc:
        return "FASTENER"
    if cc in ("APTP", "APTPV", "APU"):
        return "FINISHED_GOOD"
    if cc == "APHH":
        return "RAW_MATERIAL"
    return "FINISHED_GOOD"


def extract_row_images_from_xlsx(xlsx_path: Path, seen_hashes: dict[str, str]) -> dict[int, str]:
    """
    Trích xuất toàn bộ ảnh nhúng trong 1 file xlsx theo tọa độ hàng (1-indexed Excel row -> '/uploads/products/<hash>.<ext>').
    Dùng MD5 hash để khử trùng lặp nếu nhiều dòng dùng chung 1 ảnh.
    """
    row_to_url: dict[int, str] = {}
    with zipfile.ZipFile(xlsx_path, "r") as z:
        names = z.namelist()
        drawing_xmls = sorted(n for n in names if re.match(r"xl/drawings/drawing\d+\.xml$", n))
        for dxml in drawing_xmls:
            base = Path(dxml).name
            rels_path = f"xl/drawings/_rels/{base}.rels"
            if rels_path not in names:
                continue

            rid_to_target: dict[str, str] = {}
            rels_root = ET.fromstring(z.read(rels_path))
            for rel in rels_root:
                rid = rel.attrib.get("Id", "")
                tgt = rel.attrib.get("Target", "")
                if rid and tgt:
                    # ../media/image1.png -> xl/media/image1.png
                    clean_tgt = tgt.replace("../", "xl/") if tgt.startswith("../") else tgt.lstrip("/")
                    if clean_tgt in names:
                        rid_to_target[rid] = clean_tgt

            root = ET.fromstring(z.read(dxml))
            ns = {
                "xdr": "http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing",
                "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
                "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
            }
            for anchor in list(root.findall("xdr:oneCellAnchor", ns)) + list(
                root.findall("xdr:twoCellAnchor", ns)
            ):
                from_el = anchor.find("xdr:from", ns)
                blip_el = anchor.find(".//a:blip", ns)
                if from_el is None or blip_el is None:
                    continue
                row_el = from_el.find("xdr:row", ns)
                if row_el is None or row_el.text is None:
                    continue
                excel_row_1idx = int(row_el.text) + 1
                embed_id = blip_el.attrib.get(
                    "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed", ""
                )
                target = rid_to_target.get(embed_id)
                if not target:
                    continue
                raw_bytes = z.read(target)
                md5 = hashlib.md5(raw_bytes).hexdigest()[:16]
                if md5 not in seen_hashes:
                    ext = Path(target).suffix.lower() or ".png"
                    if ext not in (".png", ".jpg", ".jpeg", ".webp", ".gif"):
                        ext = ".png"
                    fname = f"{md5}{ext}"
                    out_file = IMG_OUT_DIR / fname
                    out_file.write_bytes(raw_bytes)
                    seen_hashes[md5] = f"/uploads/products/{fname}"
                row_to_url[excel_row_1idx] = seen_hashes[md5]
    return row_to_url


def main() -> None:
    IMG_OUT_DIR.mkdir(parents=True, exist_ok=True)
    # Clean old extracted images
    for old_f in IMG_OUT_DIR.glob("*"):
        if old_f.is_file():
            old_f.unlink()

    files = sorted(glob.glob(str(HANG_HOA_DIR / "*.xlsx")))
    if not files:
        raise RuntimeError(f"Không tìm thấy file Excel nào trong {HANG_HOA_DIR}")

    print(f"📂 Đang quét {len(files)} file Excel trong {HANG_HOA_DIR}...")

    categories: dict[str, dict[str, str]] = {}
    groups: dict[str, dict[str, Any]] = {}
    types: dict[str, dict[str, str]] = {}
    brands: dict[str, dict[str, str]] = {}

    items_by_sku: dict[str, dict[str, Any]] = {}
    seen_img_hashes: dict[str, str] = {}
    total_rows = 0
    total_img_anchors = 0

    for fp_str in files:
        fp = Path(fp_str)
        row_images = extract_row_images_from_xlsx(fp, seen_img_hashes)
        total_img_anchors += len(row_images)

        wb = openpyxl.load_workbook(fp, read_only=True, data_only=True)
        ws = wb.active
        for row_idx, row in enumerate(ws.iter_rows(values_only=True), 1):
            if row_idx <= 3 or not row or len(row) < 10:
                continue
            sku_raw = norm_space(row[8])
            name = norm_space(row[9])
            if not sku_raw and not name:
                continue
            if not sku_raw:
                sku_raw = f"NO-SKU-{total_rows + 1}"

            sku_key = sku_raw.upper()
            total_rows += 1

            cat_code = norm_space(row[2]).upper()
            cat_name = norm_space(row[3])
            grp_code = norm_space(row[4]).upper()
            grp_name = norm_space(row[5])
            typ_code = norm_space(row[6]).upper()
            typ_name = norm_space(row[7])

            color_name = norm_space(row[10]) or "Tiêu chuẩn"
            color_code = norm_space(row[11])
            uom = norm_space(row[12]) or "Cái"
            sell_price = to_float(row[13])
            cost_price = to_float(row[14])
            c_prod = to_float(row[15]) if len(row) > 15 else 0.0
            c_factory = to_float(row[16]) if len(row) > 16 else 0.0
            c_hod = to_float(row[17]) if len(row) > 17 else 0.0
            c_cfo = to_float(row[18]) if len(row) > 18 else 0.0
            c_ceo = to_float(row[19]) if len(row) > 19 else 0.0
            c_sales = to_float(row[20]) if len(row) > 20 else 0.0
            weight_kg = to_float(row[21]) if len(row) > 21 else 0.0
            vat_pct = to_float(row[22], 8.0) if len(row) > 22 else 8.0
            stock_qty = to_float(row[23]) if len(row) > 23 else 0.0
            note = norm_space(row[24]) if len(row) > 24 else ""

            img_url = row_images.get(row_idx, "")

            brand_code, brand_name, brand_origin = detect_brand(typ_code, typ_name)

            if cat_code:
                categories[cat_code] = {
                    "code": cat_code,
                    "name": cat_name or cat_code,
                    "description": f"Danh mục hàng hóa gốc ({cat_code})",
                }
            if grp_code:
                groups[grp_code] = {
                    "code": grp_code,
                    "name": grp_name or grp_code,
                    "categoryCode": cat_code or None,
                    "defaultUom": uom,
                    "defaultDensity": 2.7 if "nhôm" in grp_name.lower() else 7.85,
                    "description": f"Nhóm hàng hóa thuộc {cat_name or cat_code}",
                }
            if typ_code:
                types[typ_code] = {
                    "code": typ_code,
                    "name": typ_name or typ_code,
                    "categoryCode": cat_code or None,
                    "description": f"Loại hàng hóa thuộc {cat_name or cat_code}",
                }
            brands[brand_code] = {
                "code": brand_code,
                "name": brand_name,
                "origin": brand_origin,
                "description": f"Thương hiệu tự tách từ phân loại hàng hóa ({brand_name})",
            }

            contract_prices = {
                "production": c_prod,
                "factory": c_factory,
                "hod": c_hod,
                "cfo": c_cfo,
                "ceo": c_ceo,
                "sales": c_sales,
            }

            variant_obj = {
                "colorName": color_name,
                "colorCode": color_code,
                "uom": uom,
                "sellPrice": sell_price,
                "costPrice": cost_price,
                "contractPrices": contract_prices,
                "weightKg": weight_kg,
                "vatPercent": vat_pct,
                "stockQty": stock_qty,
                "imageUrl": img_url,
                "note": note,
            }

            if sku_key not in items_by_sku:
                items_by_sku[sku_key] = {
                    "id": str(uuid.uuid4()),
                    "sku": sku_raw,
                    "name": name,
                    "categoryEnum": map_enum_category(cat_code, typ_code),
                    "categoryCode": cat_code or None,
                    "groupCode": grp_code or None,
                    "typeCode": typ_code or None,
                    "brandCode": brand_code,
                    "manufacturer": brand_name,
                    "description": note,
                    "thumbnailUrl": img_url,
                    "primaryUom": uom,
                    "weightKg": weight_kg,
                    "costPrice": cost_price,
                    "unitPrice": sell_price,
                    "vatPercent": vat_pct,
                    "contractPrices": contract_prices,
                    "color": color_name,
                    "totalStockQty": stock_qty,
                    "variants": [variant_obj],
                }
            else:
                it = items_by_sku[sku_key]
                it["variants"].append(variant_obj)
                it["totalStockQty"] += stock_qty
                if not it["thumbnailUrl"] and img_url:
                    it["thumbnailUrl"] = img_url
                if it["costPrice"] == 0 and cost_price > 0:
                    it["costPrice"] = cost_price
                if it["unitPrice"] == 0 and sell_price > 0:
                    it["unitPrice"] = sell_price
                if it["weightKg"] == 0 and weight_kg > 0:
                    it["weightKg"] = weight_kg
                if not it["description"] and note:
                    it["description"] = note
        wb.close()

    print(
        f"✅ Đọc xong: {total_rows} dòng | {len(items_by_sku)} mã hàng duy nhất | "
        f"{total_img_anchors} liên kết ảnh ({len(seen_img_hashes)} ảnh duy nhất lưu tại {IMG_OUT_DIR})"
    )
    print(
        f"   Phân loại: {len(categories)} Danh mục | {len(groups)} Nhóm | "
        f"{len(types)} Loại | {len(brands)} Thương hiệu"
    )

    db_url = load_database_url()
    conn = psycopg2.connect(db_url)
    conn.autocommit = False
    cur = conn.cursor()

    try:
        # 1. Xóa sạch dữ liệu nghiệp vụ cũ (giữ lại roles & users)
        existing_tables = set()
        cur.execute(
            "SELECT tablename FROM pg_tables WHERE schemaname = 'public';"
        )
        for (tname,) in cur.fetchall():
            existing_tables.add(tname)

        to_truncate = [t for t in TRUNCATE_TABLES if t in existing_tables]
        if to_truncate:
            sql = "TRUNCATE TABLE " + ", ".join(f'"{t}"' for t in to_truncate) + " RESTART IDENTITY CASCADE;"
            cur.execute(sql)
            print(f"🧹 Đã xóa sạch dữ liệu {len(to_truncate)} bảng nghiệp vụ cũ (giữ nguyên roles & users).")

        # 2. Nạp 6 Danh mục
        execute_values(
            cur,
            """
            INSERT INTO product_categories (id, code, name, description, "createdAt", "updatedAt")
            VALUES %s
            """,
            [
                (str(uuid.uuid4()), c["code"], c["name"], c["description"])
                for c in categories.values()
            ],
            template="(%s, %s, %s, %s, NOW(), NOW())",
        )

        # 3. Nạp 21 Nhóm hàng hóa
        execute_values(
            cur,
            """
            INSERT INTO product_groups (id, code, name, "categoryCode", "defaultUom", "defaultDensity", description, "createdAt", "updatedAt")
            VALUES %s
            """,
            [
                (
                    str(uuid.uuid4()),
                    g["code"],
                    g["name"],
                    g["categoryCode"],
                    g["defaultUom"],
                    g["defaultDensity"],
                    g["description"],
                )
                for g in groups.values()
            ],
            template="(%s, %s, %s, %s, %s, %s, %s, NOW(), NOW())",
        )

        # 4. Nạp 94 Loại hàng hóa
        execute_values(
            cur,
            """
            INSERT INTO product_types (id, code, name, "categoryCode", description, "createdAt", "updatedAt")
            VALUES %s
            """,
            [
                (str(uuid.uuid4()), t["code"], t["name"], t["categoryCode"], t["description"])
                for t in types.values()
            ],
            template="(%s, %s, %s, %s, %s, NOW(), NOW())",
        )

        # 5. Nạp Thương hiệu tự tách
        execute_values(
            cur,
            """
            INSERT INTO product_brands (id, code, name, origin, description, "createdAt", "updatedAt")
            VALUES %s
            """,
            [
                (str(uuid.uuid4()), b["code"], b["name"], b["origin"], b["description"])
                for b in brands.values()
            ],
            template="(%s, %s, %s, %s, %s, NOW(), NOW())",
        )

        # 6. Nạp 4.798 MasterItem
        item_rows = []
        variant_rows = []
        for it in items_by_sku.values():
            colors_list = list(dict.fromkeys(v["colorName"] for v in it["variants"] if v["colorName"]))
            aliases = [it["sku"], it["name"]] + colors_list[:5]
            item_rows.append(
                (
                    it["id"],
                    it["sku"],
                    it["name"],
                    it["categoryEnum"],
                    it["categoryCode"],
                    it["groupCode"],
                    it["typeCode"],
                    it["brandCode"],
                    it["manufacturer"],
                    it["description"],
                    "Đang kinh doanh",
                    it["thumbnailUrl"] or None,
                    "Nhôm / Kim khí / Phụ kiện",
                    colors_list[0] if colors_list else "Tiêu chuẩn",
                    f"{len(it['variants'])} màu sắc" if len(it["variants"]) > 1 else (colors_list[0] if colors_list else ""),
                    it["primaryUom"],
                    "kg",
                    it["weightKg"] if it["weightKg"] > 0 else 1.0,
                    it["costPrice"],
                    it["unitPrice"],
                    it["unitPrice"],
                    it["vatPercent"],
                    0,
                    it["totalStockQty"],
                    10,
                    100000,
                    20,
                    "Kho Trung tâm SAGO",
                    "Khu tiêu chuẩn",
                    it["manufacturer"],
                    it["sku"],
                    it["costPrice"],
                    3,
                    json.dumps(it["contractPrices"], ensure_ascii=False),
                    json.dumps({"variantCount": len(it["variants"]), "colors": colors_list}, ensure_ascii=False),
                    json.dumps(aliases, ensure_ascii=False),
                )
            )
            for v in it["variants"]:
                variant_rows.append(
                    (
                        str(uuid.uuid4()),
                        it["id"],
                        v["colorName"],
                        v["colorCode"] or None,
                        v["uom"],
                        v["sellPrice"],
                        v["costPrice"],
                        json.dumps(v["contractPrices"], ensure_ascii=False),
                        v["weightKg"],
                        v["vatPercent"],
                        v["stockQty"],
                        v["imageUrl"] or None,
                        v["note"] or None,
                    )
                )

        execute_values(
            cur,
            """
            INSERT INTO master_items (
                id, sku, name, category,
                "categoryCode", "groupCode", "typeCode", "brandCode",
                manufacturer, description, "productActiveStatus", "thumbnailUrl",
                material, color, "specText",
                "primaryUom", "secondaryUom", "conversionRatio",
                "costPrice", "unitPrice", "wholesalePrice", "vatPercent", "processingCost",
                "totalStockQty", "minStockAlert", "maxStockLevel", "warningStockLevel",
                "warehouseName", "storageBin",
                "supplierName", "supplierItemCode", "supplierImportPrice", "leadTimeDays",
                "contractPricesJson", "extraSpecsJson", "aiAliases",
                "createdAt", "updatedAt"
            ) VALUES %s
            """,
            item_rows,
            template=(
                "(%s, %s, %s, %s::\"ItemCategory\", "
                "%s, %s, %s, %s, "
                "%s, %s, %s, %s, "
                "%s, %s, %s, "
                "%s, %s, %s, "
                "%s, %s, %s, %s, %s, "
                "%s, %s, %s, %s, "
                "%s, %s, "
                "%s, %s, %s, %s, "
                "%s::jsonb, %s::jsonb, %s::jsonb, "
                "NOW(), NOW())"
            ),
            page_size=500,
        )

        # 7. Nạp 22.792 ProductVariant (biến thể màu)
        execute_values(
            cur,
            """
            INSERT INTO product_variants (
                id, "itemId", "colorName", "colorCode", uom,
                "sellPrice", "costPrice", "contractPricesJson",
                "weightKg", "vatPercent", "stockQty", "imageUrl", note,
                "createdAt", "updatedAt"
            ) VALUES %s
            """,
            variant_rows,
            template="(%s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s, %s, %s, %s, %s, NOW(), NOW())",
            page_size=1000,
        )

        conn.commit()
        print("🎉 ĐÃ NẠP TOÀN BỘ DỮ LIỆU VÀO POSTGRESQL THÀNH CÔNG!")

        # Đối soát ngay trong DB
        for tbl in ("roles", "users", "orders", "customers", "product_categories", "product_groups", "product_types", "product_brands", "master_items", "product_variants"):
            cur.execute(f'SELECT COUNT(*) FROM "{tbl}";')
            print(f"   {tbl}: {cur.fetchone()[0]:,} bản ghi")
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        cur.close()
        conn.close()


if __name__ == "__main__":
    main()
