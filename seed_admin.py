import sqlite3, hashlib, os, hmac

def hash_password(password, salt=None):
    if salt is None:
        salt = os.urandom(16).hex()
    digest = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(salt), 200_000).hex()
    return salt, digest

conn = sqlite3.connect('inventory.db')
c = conn.cursor()

c.execute('''CREATE TABLE IF NOT EXISTS users
             (id INTEGER PRIMARY KEY AUTOINCREMENT,
              username TEXT NOT NULL UNIQUE,
              salt TEXT NOT NULL,
              password_hash TEXT NOT NULL,
              reset_code_hash TEXT,
              reset_code_expiry TEXT,
              is_admin INTEGER NOT NULL DEFAULT 0)''')

admins = [
    ("imran.laurent.may@gmail.com", "alexor974"),
    ("may.laurent@gmail.com", "alexos974"),
]

for username, password in admins:
    existing = c.execute("SELECT 1 FROM users WHERE username = ? COLLATE NOCASE", (username,)).fetchone()
    salt, digest = hash_password(password)
    if existing:
        c.execute("UPDATE users SET salt=?, password_hash=?, is_admin=1 WHERE username=? COLLATE NOCASE",
                  (salt, digest, username))
        print(f"Mis à jour : {username} (admin)")
    else:
        c.execute("INSERT INTO users (username, salt, password_hash, is_admin) VALUES (?, ?, ?, 1)",
                  (username, salt, digest))
        print(f"Créé : {username} (admin)")

conn.commit()
conn.close()
