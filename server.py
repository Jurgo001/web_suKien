#!/usr/bin/env python3
"""
EVENTORA V3 — Local HTTP Server + SQLite Database + JSON Sync
Chỉ sử dụng thư viện chuẩn của Python (không cần cài đặt thư viện bên ngoài).
Chạy: python server.py
"""

from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import sqlite3
import sys
import threading
from urllib.parse import urlparse


ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "eventora.sqlite")

JSON_FILES = {
    "products": os.path.join(DATA_DIR, "products.json"),
    "categories": os.path.join(DATA_DIR, "categories.json"),
    "events": os.path.join(DATA_DIR, "events.json"),
    "packages": os.path.join(DATA_DIR, "packages.json"),
    "users": os.path.join(DATA_DIR, "users.json"),
    "orders": os.path.join(DATA_DIR, "orders.json"),
}

DB_LOCK = threading.Lock()


def ensure_utf8_console():
    """Đảm bảo in tiếng Việt không bị lỗi font trên Windows terminal."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8")
            except Exception:
                pass


def normalize_phone(value):
    """Chuẩn hóa số điện thoại bằng cách bỏ khoảng trắng, dấu chấm và gạch ngang."""
    return "".join(ch for ch in str(value or "").strip() if ch not in " .-")


def generate_id(prefix):
    """Tạo mã định danh duy nhất gọn nhẹ."""
    stamp = datetime.now().strftime("%Y%m%d%H%M%S%f")[-10:]
    return f"{prefix}{stamp}"


def read_json_file(path, default=None):
    """Đọc tệp JSON UTF-8 an toàn."""
    if not os.path.isfile(path):
        return [] if default is None else default
    with open(path, "r", encoding="utf-8") as fp:
        return json.load(fp)


def write_json_file(path, payload):
    """Ghi đồng bộ tệp JSON UTF-8 với format indent=2, ensure_ascii=False."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp_path = f"{path}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as fp:
        json.dump(payload, fp, indent=2, ensure_ascii=False)
        fp.write("\n")
    os.replace(tmp_path, path)


def get_connection():
    """Mở kết nối SQLite với row_factory dạng dict-like."""
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_database():
    """Khởi tạo schema SQLite và nạp dữ liệu gốc từ data/*.json nếu bảng rỗng."""
    with DB_LOCK:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.executescript(
                """
                CREATE TABLE IF NOT EXISTS products (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    mode TEXT NOT NULL DEFAULT 'buy',
                    price REAL NOT NULL DEFAULT 0,
                    oldPrice REAL NOT NULL DEFAULT 0,
                    stock INTEGER NOT NULL DEFAULT 0,
                    rating REAL NOT NULL DEFAULT 4.8,
                    reviewCount INTEGER NOT NULL DEFAULT 16,
                    reviews_json TEXT DEFAULT '[]',
                    icon TEXT DEFAULT '',
                    image TEXT DEFAULT '',
                    description TEXT DEFAULT '',
                    size TEXT DEFAULT '',
                    color TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS categories (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL UNIQUE
                );

                CREATE TABLE IF NOT EXISTS events (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    title TEXT DEFAULT '',
                    description TEXT DEFAULT '',
                    wall TEXT DEFAULT '#132920',
                    accent TEXT DEFAULT '#9E7B42',
                    secondary TEXT DEFAULT '#785923',
                    icon TEXT DEFAULT '',
                    price REAL NOT NULL DEFAULT 0,
                    image TEXT DEFAULT '',
                    products_json TEXT DEFAULT '[]'
                );

                CREATE TABLE IF NOT EXISTS packages (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    tier TEXT DEFAULT 'Basic',
                    price REAL NOT NULL DEFAULT 0,
                    guests INTEGER NOT NULL DEFAULT 30,
                    event TEXT DEFAULT '',
                    description TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    phone TEXT DEFAULT '',
                    password TEXT NOT NULL DEFAULT '123456',
                    role TEXT NOT NULL DEFAULT 'customer',
                    address TEXT DEFAULT '',
                    avatar TEXT DEFAULT '',
                    voucher_json TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS orders (
                    id TEXT PRIMARY KEY,
                    orderType TEXT NOT NULL DEFAULT 'order',
                    name TEXT NOT NULL,
                    email TEXT DEFAULT '',
                    phone TEXT DEFAULT '',
                    address TEXT DEFAULT '',
                    delivery TEXT DEFAULT 'delivery',
                    payment TEXT DEFAULT '',
                    date TEXT DEFAULT '',
                    time TEXT DEFAULT '',
                    location TEXT DEFAULT '',
                    guests INTEGER DEFAULT 0,
                    budget REAL DEFAULT 0,
                    event TEXT DEFAULT '',
                    package TEXT DEFAULT '',
                    extras_json TEXT DEFAULT '[]',
                    note TEXT DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'Chờ xác nhận',
                    total REAL NOT NULL DEFAULT 0,
                    paymentMethod TEXT DEFAULT '',
                    paidAmount REAL NOT NULL DEFAULT 0,
                    remainingAmount REAL NOT NULL DEFAULT 0,
                    userId TEXT DEFAULT '',
                    items_json TEXT DEFAULT '[]',
                    createdAt TEXT NOT NULL DEFAULT ''
                );
                """
            )

            # Đảm bảo cột voucher_json, spin_json & các cột thanh toán tồn tại nếu SQLite đã khởi tạo từ phiên bản trước
            user_cols = [r["name"] for r in cur.execute("PRAGMA table_info(users)")]
            if "voucher_json" not in user_cols:
                cur.execute("ALTER TABLE users ADD COLUMN voucher_json TEXT DEFAULT ''")
            if "spin_json" not in user_cols:
                cur.execute("ALTER TABLE users ADD COLUMN spin_json TEXT DEFAULT ''")

            order_cols = [r["name"] for r in cur.execute("PRAGMA table_info(orders)")]
            if "paymentMethod" not in order_cols:
                cur.execute("ALTER TABLE orders ADD COLUMN paymentMethod TEXT DEFAULT ''")
            if "paidAmount" not in order_cols:
                cur.execute("ALTER TABLE orders ADD COLUMN paidAmount REAL NOT NULL DEFAULT 0")
            if "remainingAmount" not in order_cols:
                cur.execute("ALTER TABLE orders ADD COLUMN remainingAmount REAL NOT NULL DEFAULT 0")

            prod_cols = [r["name"] for r in cur.execute("PRAGMA table_info(products)")]
            if "reviewCount" not in prod_cols:
                cur.execute("ALTER TABLE products ADD COLUMN reviewCount INTEGER NOT NULL DEFAULT 16")
            if "reviews_json" not in prod_cols:
                cur.execute("ALTER TABLE products ADD COLUMN reviews_json TEXT DEFAULT '[]'")

            # Nạp dữ liệu gốc nếu bảng đang trống
            if cur.execute("SELECT COUNT(*) FROM categories").fetchone()[0] == 0:
                for row in read_json_file(JSON_FILES["categories"], []):
                    cur.execute(
                        "INSERT OR IGNORE INTO categories (id, name) VALUES (?, ?)",
                        (str(row.get("id", "")), str(row.get("name", ""))),
                    )

            if cur.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
                for row in read_json_file(JSON_FILES["products"], []):
                    cur.execute(
                        """
                        INSERT OR IGNORE INTO products (
                            id, name, category, mode, price, oldPrice, stock,
                            rating, icon, image, description, size, color
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(row.get("id", "")),
                            str(row.get("name", "")),
                            str(row.get("category", "")),
                            str(row.get("mode", "buy")),
                            float(row.get("price", 0) or 0),
                            float(row.get("oldPrice", 0) or 0),
                            int(row.get("stock", 0) or 0),
                            float(row.get("rating", 4.8) or 4.8),
                            str(row.get("icon", "")),
                            str(row.get("image", "")),
                            str(row.get("description", "")),
                            str(row.get("size", "")),
                            str(row.get("color", "")),
                        ),
                    )

            if cur.execute("SELECT COUNT(*) FROM events").fetchone()[0] == 0:
                for row in read_json_file(JSON_FILES["events"], []):
                    cur.execute(
                        """
                        INSERT OR IGNORE INTO events (
                            id, name, title, description, wall, accent,
                            secondary, icon, price, image, products_json
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(row.get("id", "")),
                            str(row.get("name", "")),
                            str(row.get("title", "")),
                            str(row.get("description", "")),
                            str(row.get("wall", "#132920")),
                            str(row.get("accent", "#9E7B42")),
                            str(row.get("secondary", "#785923")),
                            str(row.get("icon", "")),
                            float(row.get("price", 0) or 0),
                            str(row.get("image", "")),
                            json.dumps(row.get("products", []), ensure_ascii=False),
                        ),
                    )

            if cur.execute("SELECT COUNT(*) FROM packages").fetchone()[0] == 0:
                for row in read_json_file(JSON_FILES["packages"], []):
                    cur.execute(
                        """
                        INSERT OR IGNORE INTO packages (
                            id, name, tier, price, guests, event, description
                        ) VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(row.get("id", "")),
                            str(row.get("name", "")),
                            str(row.get("tier", "Basic")),
                            float(row.get("price", 0) or 0),
                            int(row.get("guests", 30) or 30),
                            str(row.get("event", "")),
                            str(row.get("description", "")),
                        ),
                    )

            if cur.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
                for row in read_json_file(JSON_FILES["users"], []):
                    cur.execute(
                        """
                        INSERT OR IGNORE INTO users (
                            id, name, email, phone, password, role, address, avatar
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(row.get("id", "")),
                            str(row.get("name", "")),
                            str(row.get("email", "")).strip(),
                            normalize_phone(row.get("phone", "")),
                            str(row.get("password") or "123456"),
                            str(row.get("role", "customer")),
                            str(row.get("address", "")),
                            str(row.get("avatar", "")),
                        ),
                    )

            if (
                cur.execute("SELECT COUNT(*) FROM orders").fetchone()[0] == 0
                and os.path.isfile(JSON_FILES["orders"])
            ):
                for row in read_json_file(JSON_FILES["orders"], []):
                    insert_or_replace_order(cur, row)

            conn.commit()
        finally:
            conn.close()


def sanitize_user(row):
    """Ẩn mật khẩu khi trả về thông tin người dùng hoặc xuất JSON."""
    item = dict(row)
    item.pop("password", None)
    raw_voucher = item.pop("voucher_json", "")
    if raw_voucher:
        try:
            item["voucher"] = json.loads(raw_voucher)
        except json.JSONDecodeError:
            item["voucher"] = None
    else:
        item["voucher"] = None

    raw_spin = item.pop("spin_json", "")
    if raw_spin:
        try:
            item["spinState"] = json.loads(raw_spin)
        except json.JSONDecodeError:
            item["spinState"] = None
    else:
        item["spinState"] = None
    return item


def default_review_count(product_id):
    digits = "".join(ch for ch in str(product_id or "") if ch.isdigit())
    seed_val = int(digits) if digits else sum(ord(c) for c in str(product_id or "P1"))
    return 12 + (seed_val * 5) % 17


def serialize_product(row):
    item = dict(row)
    item["price"] = int(item["price"]) if float(item["price"]).is_integer() else item["price"]
    item["oldPrice"] = int(item["oldPrice"]) if float(item["oldPrice"]).is_integer() else item["oldPrice"]
    item["stock"] = int(item["stock"])
    item["rating"] = round(float(item["rating"]), 1)
    rc = int(item.get("reviewCount") or 0)
    item["reviewCount"] = rc if rc > 0 else default_review_count(item.get("id"))
    raw_reviews = item.pop("reviews_json", "[]")
    try:
        item["reviews"] = json.loads(raw_reviews) if raw_reviews else []
    except json.JSONDecodeError:
        item["reviews"] = []
    return item


def serialize_event(row):
    item = dict(row)
    raw_products = item.pop("products_json", "[]")
    try:
        item["products"] = json.loads(raw_products) if raw_products else []
    except json.JSONDecodeError:
        item["products"] = []
    item["price"] = int(item["price"]) if float(item["price"]).is_integer() else item["price"]
    return item


def serialize_package(row):
    item = dict(row)
    item["price"] = int(item["price"]) if float(item["price"]).is_integer() else item["price"]
    item["guests"] = int(item["guests"])
    return item


def serialize_order(row):
    item = dict(row)
    raw_items = item.pop("items_json", "[]")
    raw_extras = item.pop("extras_json", "[]")
    try:
        item["items"] = json.loads(raw_items) if raw_items else []
    except json.JSONDecodeError:
        item["items"] = []
    try:
        item["extras"] = json.loads(raw_extras) if raw_extras else []
    except json.JSONDecodeError:
        item["extras"] = []
    item["total"] = int(item["total"]) if float(item["total"]).is_integer() else item["total"]
    item["paidAmount"] = int(item.get("paidAmount") or 0) if float(item.get("paidAmount") or 0).is_integer() else float(item.get("paidAmount") or 0)
    item["remainingAmount"] = int(item.get("remainingAmount") or 0) if float(item.get("remainingAmount") or 0).is_integer() else float(item.get("remainingAmount") or 0)
    item["budget"] = int(item["budget"]) if float(item["budget"]).is_integer() else item["budget"]
    item["guests"] = int(item["guests"] or 0)
    return item


def insert_or_replace_order(cur, payload):
    order_id = str(payload.get("id") or "").strip() or generate_id(
        "DS" if payload.get("orderType") == "booking" else "DH"
    )
    order_type = "booking" if payload.get("orderType") == "booking" else "order"
    created_at = str(payload.get("createdAt") or datetime.now().isoformat(timespec="seconds"))
    total_val = float(payload.get("total", 0) or 0)
    paid_val = float(payload.get("paidAmount", total_val if payload.get("paidAmount") is None else payload.get("paidAmount")) or 0)
    remaining_val = float(payload.get("remainingAmount", max(0.0, total_val - paid_val)) or 0)

    cur.execute(
        """
        INSERT OR REPLACE INTO orders (
            id, orderType, name, email, phone, address, delivery, payment,
            date, time, location, guests, budget, event, package,
            extras_json, note, status, total, paymentMethod, paidAmount, remainingAmount,
            userId, items_json, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            order_id,
            order_type,
            str(payload.get("name", "")).strip(),
            str(payload.get("email", "")).strip(),
            normalize_phone(payload.get("phone", "")),
            str(payload.get("address", "")).strip(),
            str(payload.get("delivery", "delivery")),
            str(payload.get("payment", "")),
            str(payload.get("date", "")),
            str(payload.get("time", "")),
            str(payload.get("location", "")).strip(),
            int(payload.get("guests", 0) or 0),
            float(payload.get("budget", 0) or 0),
            str(payload.get("event", "")),
            str(payload.get("package", "")),
            json.dumps(payload.get("extras", []), ensure_ascii=False),
            str(payload.get("note", "")).strip(),
            str(payload.get("status") or "Chờ xác nhận"),
            total_val,
            str(payload.get("paymentMethod") or payload.get("payment") or ""),
            paid_val,
            remaining_val,
            str(payload.get("userId") or ""),
            json.dumps(payload.get("items", []), ensure_ascii=False),
            created_at,
        ),
    )
    return order_id


def sync_table_to_json(conn, entity):
    """Đồng bộ dữ liệu từ bảng SQLite ra tệp JSON tương ứng trong thư mục data/."""
    cur = conn.cursor()
    if entity == "products":
        rows = [serialize_product(r) for r in cur.execute("SELECT * FROM products ORDER BY id")]
        write_json_file(JSON_FILES["products"], rows)
    elif entity == "packages":
        rows = [serialize_package(r) for r in cur.execute("SELECT * FROM packages ORDER BY id")]
        write_json_file(JSON_FILES["packages"], rows)
    elif entity == "categories":
        rows = [dict(r) for r in cur.execute("SELECT * FROM categories ORDER BY id")]
        write_json_file(JSON_FILES["categories"], rows)
    elif entity == "events":
        rows = [serialize_event(r) for r in cur.execute("SELECT * FROM events ORDER BY id")]
        write_json_file(JSON_FILES["events"], rows)
    elif entity == "users":
        rows = [sanitize_user(r) for r in cur.execute("SELECT * FROM users ORDER BY id")]
        write_json_file(JSON_FILES["users"], rows)
    elif entity == "orders":
        rows = [
            serialize_order(r)
            for r in cur.execute("SELECT * FROM orders ORDER BY createdAt DESC, id DESC")
        ]
        write_json_file(JSON_FILES["orders"], rows)


def get_bootstrap_payload():
    """Truy vấn toàn bộ dữ liệu chính từ SQLite cho API GET /api/bootstrap."""
    with DB_LOCK:
        conn = get_connection()
        try:
            cur = conn.cursor()
            products = [serialize_product(r) for r in cur.execute("SELECT * FROM products ORDER BY id")]
            categories = [dict(r) for r in cur.execute("SELECT * FROM categories ORDER BY id")]
            events = [serialize_event(r) for r in cur.execute("SELECT * FROM events ORDER BY id")]
            packages = [serialize_package(r) for r in cur.execute("SELECT * FROM packages ORDER BY id")]
            users = [sanitize_user(r) for r in cur.execute("SELECT * FROM users ORDER BY id")]
            all_orders = [
                serialize_order(r)
                for r in cur.execute("SELECT * FROM orders ORDER BY createdAt DESC, id DESC")
            ]
            orders = [o for o in all_orders if o.get("orderType") != "booking"]
            bookings = [o for o in all_orders if o.get("orderType") == "booking"]
            return {
                "ok": True,
                "storage": "sqlite+json",
                "products": products,
                "categories": categories,
                "events": events,
                "packages": packages,
                "users": users,
                "orders": orders,
                "bookings": bookings,
            }
        finally:
            conn.close()


class EventoraHandler(SimpleHTTPRequestHandler):
    """HTTP Handler phục vụ cả static files và REST JSON API cho EVENTORA V3."""

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def log_message(self, format_str, *args):
        timestamp = datetime.now().strftime("%H:%M:%S")
        sys.stdout.write(f"[{timestamp}] {self.address_string()} - {format_str % args}\n")
        sys.stdout.flush()

    def send_json(self, status_code, payload):
        body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        route = parsed.path

        if route == "/api/bootstrap":
            try:
                self.send_json(200, get_bootstrap_payload())
            except Exception as err:
                self.send_json(500, {"ok": False, "error": f"Lỗi đọc SQLite: {err}"})
            return

        # Chặn tải trực tiếp tệp SQLite nhị phân qua HTTP
        if route.lower().endswith(".sqlite") or route.lower().endswith(".db"):
            self.send_json(403, {"ok": False, "error": "Không được phép truy cập trực tiếp tệp database."})
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        route = parsed.path

        try:
            payload = self.read_json_body()
        except Exception:
            self.send_json(400, {"ok": False, "error": "Dữ liệu JSON gửi lên không hợp lệ."})
            return

        try:
            if route == "/api/auth/register":
                self.handle_register(payload)
            elif route == "/api/auth/login":
                self.handle_login(payload)
            elif route == "/api/users/update":
                self.handle_user_update(payload)
            elif route == "/api/orders":
                self.handle_orders(payload)
            elif route == "/api/admin/products":
                self.handle_admin_products(payload)
            elif route.startswith("/api/products/") and route.endswith("/reviews"):
                prod_id = route[len("/api/products/") : -len("/reviews")].strip("/")
                self.handle_product_review(prod_id, payload)
            else:
                self.send_json(404, {"ok": False, "error": f"API endpoint không tồn tại: {route}"})
        except Exception as err:
            self.send_json(500, {"ok": False, "error": f"Lỗi xử lý máy chủ: {err}"})

    def handle_product_review(self, product_id, payload):
        stars = int(payload.get("stars", 0) or 0)
        if stars < 1 or stars > 5:
            self.send_json(400, {"ok": False, "error": "Số sao đánh giá phải từ 1 đến 5."})
            return

        comment = str(payload.get("comment", "")).strip()
        if len(comment) < 3:
            self.send_json(400, {"ok": False, "error": "Vui lòng nhập nhận xét tối thiểu 3 ký tự."})
            return

        order_id = str(payload.get("orderId", "")).strip()
        author = str(payload.get("author", "Khách hàng EVENTORA")).strip() or "Khách hàng EVENTORA"
        review_date = str(payload.get("date") or datetime.now().strftime("%Y-%m-%d"))

        with DB_LOCK:
            conn = get_connection()
            try:
                cur = conn.cursor()
                row = cur.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
                if not row:
                    self.send_json(404, {"ok": False, "error": "Không tìm thấy sản phẩm để đánh giá."})
                    return

                prod = serialize_product(row)
                existing_reviews = prod.get("reviews", [])
                if order_id and any(str(r.get("orderId", "")) == order_id for r in existing_reviews):
                    self.send_json(409, {"ok": False, "error": "Bạn đã đánh giá sản phẩm này trong đơn hàng rồi."})
                    return

                old_rating = float(prod["rating"])
                old_count = int(prod["reviewCount"])
                new_count = old_count + 1
                new_rating = round(((old_rating * old_count) + stars) / new_count, 1)

                review_entry = {
                    "id": generate_id("RV"),
                    "orderId": order_id,
                    "author": author,
                    "stars": stars,
                    "comment": comment,
                    "date": review_date,
                    "verified": True,
                }
                next_reviews = [review_entry] + existing_reviews

                cur.execute(
                    "UPDATE products SET rating = ?, reviewCount = ?, reviews_json = ? WHERE id = ?",
                    (new_rating, new_count, json.dumps(next_reviews, ensure_ascii=False), product_id),
                )
                conn.commit()
                sync_table_to_json(conn, "products")
                updated = cur.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
                self.send_json(200, {"ok": True, "product": serialize_product(updated), "review": review_entry})
            finally:
                conn.close()

    def handle_register(self, payload):
        name = str(payload.get("name", "")).strip()
        email = str(payload.get("email", "")).strip().lower()
        phone = normalize_phone(payload.get("phone", ""))
        password = str(payload.get("password", ""))
        address = str(payload.get("address", "")).strip()
        avatar = str(payload.get("avatar", "")).strip()

        if len(name) < 2:
            self.send_json(400, {"ok": False, "field": "name", "error": "Vui lòng nhập họ và tên hợp lệ (tối thiểu 2 ký tự)."})
            return
        if not email or "@" not in email:
            self.send_json(400, {"ok": False, "field": "email", "error": "Định dạng email không hợp lệ."})
            return
        if len(address) < 5:
            self.send_json(400, {"ok": False, "field": "address", "error": "Vui lòng nhập đầy đủ địa chỉ giao/lắp đặt (tối thiểu 5 ký tự)."})
            return
        if len(password) < 6:
            self.send_json(400, {"ok": False, "field": "password", "error": "Mật khẩu phải có tối thiểu 6 ký tự."})
            return

        with DB_LOCK:
            conn = get_connection()
            try:
                cur = conn.cursor()
                if cur.execute("SELECT id FROM users WHERE LOWER(email) = ?", (email,)).fetchone():
                    self.send_json(409, {"ok": False, "field": "email", "error": "Email này đã được sử dụng cho tài khoản khác."})
                    return

                if phone and cur.execute("SELECT id FROM users WHERE phone = ? AND phone != ''", (phone,)).fetchone():
                    self.send_json(409, {"ok": False, "field": "phone", "error": "Số điện thoại này đã được đăng ký trước đó."})
                    return

                user_id = str(payload.get("id") or "").strip() or generate_id("U")
                cur.execute(
                    """
                    INSERT INTO users (id, name, email, phone, password, role, address, avatar)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (user_id, name, email, phone, password, "customer", address, avatar),
                )
                conn.commit()
                sync_table_to_json(conn, "users")
                row = cur.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
                self.send_json(201, {"ok": True, "user": sanitize_user(row)})
            finally:
                conn.close()

    def handle_login(self, payload):
        email = str(payload.get("email", "")).strip().lower()
        password = str(payload.get("password", ""))

        if not email or not password:
            self.send_json(400, {"ok": False, "error": "Vui lòng nhập đầy đủ email và mật khẩu."})
            return

        with DB_LOCK:
            conn = get_connection()
            try:
                cur = conn.cursor()
                row = cur.execute("SELECT * FROM users WHERE LOWER(email) = ?", (email,)).fetchone()
                if not row:
                    self.send_json(401, {"ok": False, "field": "email", "error": "Tài khoản với email này chưa tồn tại."})
                    return
                stored_password = row["password"] or "123456"
                if stored_password != password:
                    self.send_json(401, {"ok": False, "field": "password", "error": "Mật khẩu không chính xác."})
                    return
                self.send_json(200, {"ok": True, "user": sanitize_user(row)})
            finally:
                conn.close()

    def handle_user_update(self, payload):
        user_id = str(payload.get("id", "")).strip()
        email = str(payload.get("email", "")).strip().lower()
        if not user_id and not email:
            self.send_json(400, {"ok": False, "error": "Thiếu thông tin định danh tài khoản cần cập nhật."})
            return

        with DB_LOCK:
            conn = get_connection()
            try:
                cur = conn.cursor()
                if user_id:
                    existing = cur.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
                else:
                    existing = cur.execute("SELECT * FROM users WHERE LOWER(email) = ?", (email,)).fetchone()

                if not existing:
                    self.send_json(404, {"ok": False, "error": "Không tìm thấy tài khoản người dùng."})
                    return

                next_name = str(payload.get("name", existing["name"])).strip()
                if len(next_name) < 2:
                    self.send_json(400, {"ok": False, "field": "name", "error": "Họ và tên phải có tối thiểu 2 ký tự."})
                    return

                next_phone = (
                    normalize_phone(payload.get("phone"))
                    if "phone" in payload
                    else existing["phone"]
                )
                if next_phone:
                    dup_phone = cur.execute(
                        "SELECT id FROM users WHERE phone = ? AND id != ?",
                        (next_phone, existing["id"]),
                    ).fetchone()
                    if dup_phone:
                        self.send_json(409, {"ok": False, "field": "phone", "error": "Số điện thoại này đã thuộc về tài khoản khác."})
                        return

                next_address = (
                    str(payload.get("address", "")).strip()
                    if "address" in payload
                    else existing["address"]
                )
                next_avatar = (
                    str(payload.get("avatar", "")).strip()
                    if "avatar" in payload
                    else existing["avatar"]
                )
                next_voucher_json = existing["voucher_json"] or ""
                if "voucher" in payload:
                    v_obj = payload.get("voucher")
                    next_voucher_json = (
                        json.dumps(v_obj, ensure_ascii=False)
                        if isinstance(v_obj, dict)
                        else ""
                    )
                next_spin_json = existing["spin_json"] if "spin_json" in existing.keys() else ""
                if "spinState" in payload:
                    s_obj = payload.get("spinState")
                    next_spin_json = (
                        json.dumps(s_obj, ensure_ascii=False)
                        if isinstance(s_obj, dict)
                        else ""
                    )
                next_password = existing["password"] or "123456"

                new_password = str(payload.get("newPassword", ""))
                if new_password:
                    current_password = str(payload.get("currentPassword", ""))
                    if current_password and current_password != next_password:
                        self.send_json(400, {"ok": False, "field": "currentPassword", "error": "Mật khẩu hiện tại không chính xác."})
                        return
                    if len(new_password) < 6:
                        self.send_json(400, {"ok": False, "field": "newPassword", "error": "Mật khẩu mới phải có tối thiểu 6 ký tự."})
                        return
                    next_password = new_password

                cur.execute(
                    """
                    UPDATE users
                    SET name = ?, phone = ?, address = ?, avatar = ?, password = ?, voucher_json = ?, spin_json = ?
                    WHERE id = ?
                    """,
                    (
                        next_name,
                        next_phone,
                        next_address,
                        next_avatar,
                        next_password,
                        next_voucher_json,
                        next_spin_json,
                        existing["id"],
                    ),
                )
                conn.commit()
                sync_table_to_json(conn, "users")
                updated = cur.execute("SELECT * FROM users WHERE id = ?", (existing["id"],)).fetchone()
                self.send_json(200, {"ok": True, "user": sanitize_user(updated)})
            finally:
                conn.close()

    def handle_orders(self, payload):
        action = str(payload.get("action", "create")).strip().lower()

        with DB_LOCK:
            conn = get_connection()
            try:
                cur = conn.cursor()

                # Cập nhật trạng thái (ví dụ hủy đơn hàng / đặt lịch)
                if action in ("cancel", "status"):
                    order_id = str(payload.get("id", "")).strip()
                    existing = cur.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                    if not existing:
                        self.send_json(404, {"ok": False, "error": "Không tìm thấy đơn hàng cần cập nhật."})
                        return
                    next_status = "Đã hủy" if action == "cancel" else str(payload.get("status", existing["status"]))
                    if action == "cancel" and existing["status"] != "Đã hủy" and existing["orderType"] == "order":
                        try:
                            items = json.loads(existing["items_json"] or "[]")
                        except json.JSONDecodeError:
                            items = []
                        restored_any = False
                        for line in items:
                            if line.get("mode") == "buy":
                                qty = int(line.get("qty", 0) or 0)
                                pid = str(line.get("productId", ""))
                                if pid and qty > 0:
                                    cur.execute("UPDATE products SET stock = stock + ? WHERE id = ?", (qty, pid))
                                    restored_any = True
                        if restored_any:
                            sync_table_to_json(conn, "products")

                    cur.execute("UPDATE orders SET status = ? WHERE id = ?", (next_status, order_id))
                    conn.commit()
                    sync_table_to_json(conn, "orders")
                    updated = cur.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                    self.send_json(200, {"ok": True, "order": serialize_order(updated)})
                    return

                # Tạo hoặc cập nhật đơn hàng / đặt lịch sự kiện mới
                name = str(payload.get("name", "")).strip()
                if len(name) < 2:
                    self.send_json(400, {"ok": False, "error": "Tên khách hàng không hợp lệ."})
                    return

                order_type = "booking" if payload.get("orderType") == "booking" else "order"
                order_id = insert_or_replace_order(cur, payload)

                # Trừ tồn kho đối với sản phẩm mua đứt
                if order_type == "order" and isinstance(payload.get("items"), list):
                    stock_changed = False
                    for line in payload["items"]:
                        if line.get("mode") == "buy":
                            qty = int(line.get("qty", 0) or 0)
                            pid = str(line.get("productId", ""))
                            if pid and qty > 0:
                                cur.execute(
                                    "UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?",
                                    (qty, pid),
                                )
                                stock_changed = True
                    if stock_changed:
                        sync_table_to_json(conn, "products")

                conn.commit()
                sync_table_to_json(conn, "orders")
                saved = cur.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                self.send_json(201, {"ok": True, "order": serialize_order(saved)})
            finally:
                conn.close()

    def handle_admin_products(self, payload):
        entity = str(payload.get("entity", "products")).strip().lower()
        if entity not in ("products", "packages", "categories", "events"):
            self.send_json(400, {"ok": False, "error": f"Loại dữ liệu quản trị không hỗ trợ: {entity}"})
            return

        action = str(payload.get("action", "upsert")).strip().lower()
        item = payload.get("item") if isinstance(payload.get("item"), dict) else payload

        with DB_LOCK:
            conn = get_connection()
            try:
                cur = conn.cursor()

                if action == "delete":
                    target_id = str(payload.get("id") or item.get("id") or "").strip()
                    if not target_id:
                        self.send_json(400, {"ok": False, "error": "Thiếu mã bản ghi cần xóa."})
                        return
                    cur.execute(f"DELETE FROM {entity} WHERE id = ?", (target_id,))
                    conn.commit()
                    sync_table_to_json(conn, entity)
                    self.send_json(200, {"ok": True, "entity": entity, "action": "delete", "id": target_id})
                    return

                if entity == "products":
                    pid = str(item.get("id") or "").strip() or generate_id("P")
                    name = str(item.get("name", "")).strip()
                    if not name:
                        self.send_json(400, {"ok": False, "error": "Tên sản phẩm không được để trống."})
                        return
                    cur.execute(
                        """
                        INSERT OR REPLACE INTO products (
                            id, name, category, mode, price, oldPrice, stock,
                            rating, icon, image, description, size, color
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            pid,
                            name,
                            str(item.get("category", "Âm thanh")),
                            str(item.get("mode", "buy")),
                            float(item.get("price", 0) or 0),
                            float(item.get("oldPrice", 0) or 0),
                            int(item.get("stock", 0) or 0),
                            float(item.get("rating", 4.8) or 4.8),
                            str(item.get("icon", "speaker")),
                            str(item.get("image", "assets/images/P001.svg")),
                            str(item.get("description", "")),
                            str(item.get("size", "Tiêu chuẩn")),
                            str(item.get("color", "Champagne")),
                        ),
                    )
                    conn.commit()
                    sync_table_to_json(conn, "products")
                    row = cur.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
                    self.send_json(200, {"ok": True, "entity": entity, "action": action, "item": serialize_product(row)})
                    return

                if entity == "packages":
                    gid = str(item.get("id") or "").strip() or generate_id("G")
                    name = str(item.get("name", "")).strip()
                    if not name:
                        self.send_json(400, {"ok": False, "error": "Tên gói dịch vụ không được để trống."})
                        return
                    cur.execute(
                        """
                        INSERT OR REPLACE INTO packages (
                            id, name, tier, price, guests, event, description
                        ) VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            gid,
                            name,
                            str(item.get("tier", "Basic")),
                            float(item.get("price", 0) or 0),
                            int(item.get("guests", 30) or 30),
                            str(item.get("event", "wedding")),
                            str(item.get("description", "")),
                        ),
                    )
                    conn.commit()
                    sync_table_to_json(conn, "packages")
                    row = cur.execute("SELECT * FROM packages WHERE id = ?", (gid,)).fetchone()
                    self.send_json(200, {"ok": True, "entity": entity, "action": action, "item": serialize_package(row)})
                    return

                if entity == "categories":
                    cid = str(item.get("id") or "").strip() or generate_id("C")
                    name = str(item.get("name", "")).strip()
                    if not name:
                        self.send_json(400, {"ok": False, "error": "Tên danh mục không được để trống."})
                        return
                    cur.execute("INSERT OR REPLACE INTO categories (id, name) VALUES (?, ?)", (cid, name))
                    conn.commit()
                    sync_table_to_json(conn, "categories")
                    row = cur.execute("SELECT * FROM categories WHERE id = ?", (cid,)).fetchone()
                    self.send_json(200, {"ok": True, "entity": entity, "action": action, "item": dict(row)})
                    return

                if entity == "events":
                    eid = str(item.get("id") or "").strip() or generate_id("E")
                    name = str(item.get("name", "")).strip()
                    if not name:
                        self.send_json(400, {"ok": False, "error": "Tên chủ đề không được để trống."})
                        return
                    cur.execute(
                        """
                        INSERT OR REPLACE INTO events (
                            id, name, title, description, wall, accent,
                            secondary, icon, price, image, products_json
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            eid,
                            name,
                            str(item.get("title", "")),
                            str(item.get("description", "")),
                            str(item.get("wall", "#132920")),
                            str(item.get("accent", "#9E7B42")),
                            str(item.get("secondary", "#785923")),
                            str(item.get("icon", "arch")),
                            float(item.get("price", 0) or 0),
                            str(item.get("image", "assets/images/wedding.svg")),
                            json.dumps(item.get("products", []), ensure_ascii=False),
                        ),
                    )
                    conn.commit()
                    sync_table_to_json(conn, "events")
                    row = cur.execute("SELECT * FROM events WHERE id = ?", (eid,)).fetchone()
                    self.send_json(200, {"ok": True, "entity": entity, "action": action, "item": serialize_event(row)})
                    return
            finally:
                conn.close()


def run_server(host="0.0.0.0", port=8000):
    ensure_utf8_console()
    init_database()
    server = ThreadingHTTPServer((host, port), EventoraHandler)
    print("=" * 64)
    print("  EVENTORA V3 — SERVER SQLITE + JSON SYNC ĐANG CHẠY")
    print(f"  Địa chỉ mở trên máy : http://localhost:{port}/")
    print(f"  Địa chỉ lắng nghe   : http://{host}:{port}/")
    print(f"  Cơ sở dữ liệu       : {os.path.relpath(DB_PATH, ROOT_DIR)}")
    print("  Đồng bộ JSON        : data/products.json, packages.json, users.json, orders.json")
    print("  Nhấn Ctrl + C để dừng máy chủ.")
    print("=" * 64)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng máy chủ EVENTORA V3.")
    finally:
        server.server_close()


if __name__ == "__main__":
    port_num = int(os.environ.get("PORT", "8000"))
    if "--port" in sys.argv:
        idx = sys.argv.index("--port")
        if idx + 1 < len(sys.argv):
            port_num = int(sys.argv[idx + 1])
    run_server(host="0.0.0.0", port=port_num)
