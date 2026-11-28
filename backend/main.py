import difflib
import hashlib
import hmac
import os
import random
import re
import secrets
import smtplib
import sqlite3
from datetime import datetime, timedelta
from email.message import EmailMessage
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pydantic import BaseModel

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "inventory.db")
SECRET_KEY = os.environ.get("JWT_SECRET", "app-stock-secret-change-in-prod")
ALGORITHM = "HS256"
TOKEN_HOURS = 24 * 7

CATEGORIES = ["Boisson", "Pâtisserie", "Entretien", "Hygiène", "Autre"]
SIMILARITY_THRESHOLD = 0.82

SMTP_EMAIL = os.environ.get("SMTP_EMAIL", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_SERVER = os.environ.get("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))

app = FastAPI(title="App-Stock API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
security = HTTPBearer()


# ── DB helpers ───────────────────────────────────────────────────────────────

def db():
    return sqlite3.connect(DB_PATH)


def init_db():
    conn = db()
    c = conn.cursor()
    c.execute("""CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL DEFAULT 'Autre',
        reorder_threshold INTEGER NOT NULL DEFAULT 2,
        warning_threshold INTEGER NOT NULL DEFAULT 5)""")
    cols = [r[1] for r in c.execute("PRAGMA table_info(items)").fetchall()]
    if "category" not in cols:
        c.execute("ALTER TABLE items ADD COLUMN category TEXT NOT NULL DEFAULT 'Autre'")
    if "reorder_threshold" not in cols:
        c.execute("ALTER TABLE items ADD COLUMN reorder_threshold INTEGER NOT NULL DEFAULT 2")
    if "warning_threshold" not in cols:
        c.execute("ALTER TABLE items ADD COLUMN warning_threshold INTEGER NOT NULL DEFAULT 5")
    c.execute("""CREATE TABLE IF NOT EXISTS stock (
        item_id INTEGER,
        location TEXT CHECK(location IN ('Cave','Cuisine')),
        quantity INTEGER DEFAULT 0,
        FOREIGN KEY(item_id) REFERENCES items(id),
        PRIMARY KEY (item_id, location))""")
    c.execute("""CREATE TABLE IF NOT EXISTS categories (
        name TEXT PRIMARY KEY NOT NULL)""")
    for cat in CATEGORIES:
        c.execute("INSERT OR IGNORE INTO categories (name) VALUES (?)", (cat,))
    c.execute("""CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        reset_code_hash TEXT,
        reset_code_expiry TEXT,
        is_admin INTEGER NOT NULL DEFAULT 0)""")
    u_cols = [r[1] for r in c.execute("PRAGMA table_info(users)").fetchall()]
    if "reset_code_hash" not in u_cols:
        c.execute("ALTER TABLE users ADD COLUMN reset_code_hash TEXT")
    if "reset_code_expiry" not in u_cols:
        c.execute("ALTER TABLE users ADD COLUMN reset_code_expiry TEXT")
    if "is_admin" not in u_cols:
        c.execute("ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0")
        c.execute("UPDATE users SET is_admin=1 WHERE id=(SELECT MIN(id) FROM users)")
    conn.commit()
    conn.close()


init_db()


# ── Auth helpers ─────────────────────────────────────────────────────────────

def hash_password(password: str, salt: str = None):
    if salt is None:
        salt = os.urandom(16).hex()
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt), 200_000
    ).hex()
    return salt, digest


def verify_user_db(username: str, password: str):
    conn = db()
    row = conn.execute(
        "SELECT username, salt, password_hash, is_admin FROM users WHERE username=? COLLATE NOCASE",
        (username,),
    ).fetchone()
    conn.close()
    if not row:
        return None
    real_name, salt, stored, is_admin = row
    _, digest = hash_password(password, salt)
    if hmac.compare_digest(digest, stored):
        return real_name, bool(is_admin)
    return None


def create_token(username: str, is_admin: bool) -> str:
    exp = datetime.utcnow() + timedelta(hours=TOKEN_HOURS)
    return jwt.encode({"sub": username, "is_admin": is_admin, "exp": exp}, SECRET_KEY, ALGORITHM)


def current_user(creds: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(creds.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        return {"username": payload["sub"], "is_admin": payload["is_admin"]}
    except JWTError:
        raise HTTPException(status_code=401, detail="Token invalide ou expiré")


def require_admin(user=Depends(current_user)):
    if not user["is_admin"]:
        raise HTTPException(status_code=403, detail="Admin requis")
    return user


# ── Stock helpers ─────────────────────────────────────────────────────────────

def normalize_name(name: str) -> str:
    name = name.strip().lower().replace("'", "'")
    return re.sub(r"[\s'\-]+", "", name)


def find_duplicate(name: str):
    conn = db()
    rows = conn.execute("SELECT name FROM items").fetchall()
    conn.close()
    target = normalize_name(name)
    best_name, best_ratio = None, 0.0
    for (existing,) in rows:
        norm = normalize_name(existing)
        if norm == target:
            return "exact", existing
        ratio = difflib.SequenceMatcher(None, target, norm).ratio()
        if ratio > best_ratio:
            best_ratio, best_name = ratio, existing
    if best_ratio >= SIMILARITY_THRESHOLD:
        return "similar", best_name
    return "none", None


# ── Pydantic models ───────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str

class ResetRequest(BaseModel):
    username: str

class ResetConfirm(BaseModel):
    username: str
    code: str
    new_password: str

class AddItemRequest(BaseModel):
    name: str
    locations: list[str]
    category: str
    reorder_threshold: int = 2
    warning_threshold: int = 5
    force: bool = False

class UpdateItemRequest(BaseModel):
    category: str
    reorder_threshold: int
    warning_threshold: int

class StockDeltaRequest(BaseModel):
    delta: int

class StockSetRequest(BaseModel):
    quantity: int

class CreateUserRequest(BaseModel):
    email: str

class AddCategoryRequest(BaseModel):
    name: str


# ── Auth endpoints ─────────────────────────────────────────────────────────────

@app.post("/api/auth/login")
def login(req: LoginRequest):
    result = verify_user_db(req.username, req.password)
    if not result:
        raise HTTPException(status_code=401, detail="Identifiant ou mot de passe incorrect")
    username, is_admin = result
    return {
        "access_token": create_token(username, is_admin),
        "username": username,
        "is_admin": is_admin,
    }


@app.post("/api/auth/reset-request")
def reset_request(req: ResetRequest):
    conn = db()
    row = conn.execute(
        "SELECT username FROM users WHERE username=? COLLATE NOCASE", (req.username,)
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    real = row[0]
    code = f"{random.randint(0, 999999):06d}"
    expiry = (datetime.now() + timedelta(minutes=15)).isoformat()
    code_hash = hashlib.sha256(code.encode()).hexdigest()
    conn.execute(
        "UPDATE users SET reset_code_hash=?, reset_code_expiry=? WHERE username=?",
        (code_hash, expiry, real),
    )
    conn.commit()
    conn.close()
    try:
        msg = EmailMessage()
        msg["Subject"] = "App-Stock — Code de réinitialisation"
        msg["From"] = SMTP_EMAIL
        msg["To"] = real
        msg.set_content(f"Ton code : {code}\nValable 15 minutes.")
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as s:
            s.starttls()
            s.login(SMTP_EMAIL, SMTP_PASSWORD)
            s.send_message(msg)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur email : {e}")
    return {"message": "Code envoyé"}


@app.post("/api/auth/reset-confirm")
def reset_confirm(req: ResetConfirm):
    conn = db()
    row = conn.execute(
        "SELECT username, reset_code_hash, reset_code_expiry FROM users WHERE username=? COLLATE NOCASE",
        (req.username,),
    ).fetchone()
    if not row or not row[1]:
        conn.close()
        raise HTTPException(status_code=400, detail="Code invalide")
    real, stored_hash, expiry = row
    if datetime.now() > datetime.fromisoformat(expiry):
        conn.close()
        raise HTTPException(status_code=400, detail="Code expiré")
    if not hmac.compare_digest(hashlib.sha256(req.code.encode()).hexdigest(), stored_hash):
        conn.close()
        raise HTTPException(status_code=400, detail="Code invalide")
    salt, digest = hash_password(req.new_password)
    conn.execute(
        "UPDATE users SET salt=?, password_hash=?, reset_code_hash=NULL, reset_code_expiry=NULL WHERE username=?",
        (salt, digest, real),
    )
    conn.commit()
    conn.close()
    result = verify_user_db(real, req.new_password)
    username, is_admin = result
    return {
        "access_token": create_token(username, is_admin),
        "username": username,
        "is_admin": is_admin,
    }


# ── Stock endpoints ────────────────────────────────────────────────────────────

@app.get("/api/stock")
def get_stock(user=Depends(current_user)):
    conn = db()
    rows = conn.execute("""
        SELECT i.name, i.category,
               COALESCE(SUM(CASE WHEN s.location='Cave' THEN s.quantity ELSE 0 END),0) as cave,
               COALESCE(SUM(CASE WHEN s.location='Cuisine' THEN s.quantity ELSE 0 END),0) as cuisine,
               COALESCE(SUM(s.quantity),0) as total
        FROM items i LEFT JOIN stock s ON i.id=s.item_id
        GROUP BY i.name, i.category ORDER BY i.name
    """).fetchall()
    conn.close()
    return [{"name": r[0], "category": r[1], "cave": r[2], "cuisine": r[3], "total": r[4]} for r in rows]


@app.get("/api/stock/{location}")
def get_stock_location(location: str, user=Depends(current_user)):
    if location not in ("Cave", "Cuisine"):
        raise HTTPException(status_code=400, detail="Location invalide")
    conn = db()
    rows = conn.execute("""
        SELECT i.name, i.category, i.reorder_threshold, i.warning_threshold, s.quantity
        FROM items i JOIN stock s ON i.id=s.item_id AND s.location=?
        ORDER BY i.name
    """, (location,)).fetchall()
    conn.close()
    return [{"name": r[0], "category": r[1], "reorder_threshold": r[2], "warning_threshold": r[3], "quantity": r[4]} for r in rows]


@app.patch("/api/stock/{item_name}/{location}")
def update_stock_delta(item_name: str, location: str, req: StockDeltaRequest, user=Depends(current_user)):
    if location not in ("Cave", "Cuisine"):
        raise HTTPException(status_code=400, detail="Location invalide")
    conn = db()
    conn.execute("""
        UPDATE stock SET quantity=MAX(0, quantity+?)
        WHERE item_id=(SELECT id FROM items WHERE name=?) AND location=?
    """, (req.delta, item_name, location))
    conn.commit()
    row = conn.execute("""
        SELECT s.quantity FROM stock s JOIN items i ON s.item_id=i.id
        WHERE i.name=? AND s.location=?
    """, (item_name, location)).fetchone()
    conn.close()
    return {"quantity": row[0] if row else 0}


@app.put("/api/stock/{item_name}/{location}")
def set_stock_quantity(item_name: str, location: str, req: StockSetRequest, user=Depends(current_user)):
    if location not in ("Cave", "Cuisine"):
        raise HTTPException(status_code=400, detail="Location invalide")
    conn = db()
    item = conn.execute("SELECT id FROM items WHERE name=?", (item_name,)).fetchone()
    if not item:
        conn.close()
        raise HTTPException(status_code=404, detail="Article introuvable")
    qty = max(0, req.quantity)
    conn.execute("""
        INSERT INTO stock (item_id, location, quantity) VALUES (?,?,?)
        ON CONFLICT(item_id, location) DO UPDATE SET quantity=excluded.quantity
    """, (item[0], location, qty))
    conn.commit()
    conn.close()
    return {"quantity": qty}


@app.get("/api/stock/reorder/list")
def get_reorder(user=Depends(current_user)):
    conn = db()
    rows = conn.execute("""
        SELECT i.name, i.category, i.reorder_threshold,
               COALESCE(SUM(CASE WHEN s.location='Cave' THEN s.quantity ELSE 0 END),0) as cave,
               COALESCE(SUM(CASE WHEN s.location='Cuisine' THEN s.quantity ELSE 0 END),0) as cuisine,
               COALESCE(SUM(s.quantity),0) as total
        FROM items i LEFT JOIN stock s ON i.id=s.item_id
        GROUP BY i.name, i.category, i.reorder_threshold
        HAVING total <= i.reorder_threshold ORDER BY i.name
    """).fetchall()
    conn.close()
    return [
        {"name": r[0], "category": r[1], "reorder_threshold": r[2],
         "cave": r[3], "cuisine": r[4], "total": r[5]}
        for r in rows
    ]


# ── Item endpoints ─────────────────────────────────────────────────────────────

@app.get("/api/items")
def get_items(user=Depends(current_user)):
    conn = db()
    rows = conn.execute(
        "SELECT name, category, reorder_threshold, warning_threshold FROM items ORDER BY name"
    ).fetchall()
    conn.close()
    return [{"name": r[0], "category": r[1], "reorder_threshold": r[2], "warning_threshold": r[3]} for r in rows]


@app.post("/api/items")
def add_item(req: AddItemRequest, user=Depends(current_user)):
    if not req.force:
        dup_type, dup_name = find_duplicate(req.name)
        if dup_type == "exact":
            raise HTTPException(status_code=409, detail=f"exact:{dup_name}")
        if dup_type == "similar":
            raise HTTPException(status_code=409, detail=f"similar:{dup_name}")
    conn = db()
    try:
        conn.execute(
            "INSERT INTO items (name, category, reorder_threshold, warning_threshold) VALUES (?,?,?,?)",
            (req.name, req.category, req.reorder_threshold, req.warning_threshold),
        )
        item_id = conn.execute("SELECT id FROM items WHERE name=?", (req.name,)).fetchone()[0]
        for loc in req.locations:
            conn.execute("INSERT OR IGNORE INTO stock (item_id, location, quantity) VALUES (?,?,0)", (item_id, loc))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=409, detail="exact:existe")
    conn.close()
    return {"message": "Article ajouté"}


@app.patch("/api/items/{item_name}")
def update_item(item_name: str, req: UpdateItemRequest, user=Depends(current_user)):
    conn = db()
    conn.execute(
        "UPDATE items SET category=?, reorder_threshold=?, warning_threshold=? WHERE name=?",
        (req.category, req.reorder_threshold, req.warning_threshold, item_name),
    )
    conn.commit()
    conn.close()
    return {"message": "Article mis à jour"}


@app.delete("/api/items/{item_name}")
def delete_item(item_name: str, user=Depends(current_user)):
    conn = db()
    row = conn.execute("SELECT id FROM items WHERE name=?", (item_name,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Article introuvable")
    conn.execute("DELETE FROM stock WHERE item_id=?", (row[0],))
    conn.execute("DELETE FROM items WHERE id=?", (row[0],))
    conn.commit()
    conn.close()
    return {"message": "Article supprimé"}


# ── Category endpoints ────────────────────────────────────────────────────────

@app.get("/api/categories")
def get_categories(user=Depends(current_user)):
    conn = db()
    rows = conn.execute("SELECT name FROM categories ORDER BY name").fetchall()
    conn.close()
    return [r[0] for r in rows]


@app.post("/api/categories")
def add_category(req: AddCategoryRequest, user=Depends(require_admin)):
    name = req.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Nom invalide")
    conn = db()
    try:
        conn.execute("INSERT INTO categories (name) VALUES (?)", (name,))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=409, detail="Cette catégorie existe déjà")
    conn.close()
    return {"message": "Catégorie créée"}


@app.delete("/api/categories/{name}")
def delete_category(name: str, user=Depends(require_admin)):
    conn = db()
    row = conn.execute("SELECT 1 FROM categories WHERE name=?", (name,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Catégorie introuvable")
    conn.execute("DELETE FROM categories WHERE name=?", (name,))
    conn.commit()
    conn.close()
    return {"message": "Catégorie supprimée"}


# ── Admin endpoints ────────────────────────────────────────────────────────────

@app.post("/api/admin/users")
def create_user(req: CreateUserRequest, user=Depends(require_admin)):
    temp_password = secrets.token_urlsafe(9)
    conn = db()
    if conn.execute("SELECT 1 FROM users WHERE username=? COLLATE NOCASE", (req.email,)).fetchone():
        conn.close()
        raise HTTPException(status_code=409, detail="Utilisateur déjà existant")
    salt, digest = hash_password(temp_password)
    conn.execute("INSERT INTO users (username, salt, password_hash) VALUES (?,?,?)", (req.email, salt, digest))
    conn.commit()
    conn.close()
    try:
        msg = EmailMessage()
        msg["Subject"] = "App-Stock — Ton compte a été créé"
        msg["From"] = SMTP_EMAIL
        msg["To"] = req.email
        msg.set_content(
            f"Un compte App-Stock a été créé pour toi.\n\n"
            f"Identifiant : {req.email}\nMot de passe temporaire : {temp_password}\n\n"
            "Tu peux le changer à tout moment via « Mot de passe oublié »."
        )
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as s:
            s.starttls()
            s.login(SMTP_EMAIL, SMTP_PASSWORD)
            s.send_message(msg)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Compte créé mais erreur email : {e}")
    return {"message": f"Compte créé pour {req.email}"}
