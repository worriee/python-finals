import sqlite3
from pathlib import Path

SCHEMA_FILE = Path(__file__).with_name("schema.sql")


def connect(database):
    conn = sqlite3.connect(database)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return conn


def init_db(database):
    conn = connect(database)
    try:
        with conn:
            conn.executescript(SCHEMA_FILE.read_text(encoding="utf-8"))
    finally:
        conn.close()


def create_session(database, code, template, orientation, size, final_image):
    conn = connect(database)
    try:
        with conn:
            conn.execute(
                "INSERT INTO sessions (code, template, orientation, size, final_image)"
                " VALUES (?, ?, ?, ?, ?)",
                (code, template, orientation, size, final_image),
            )
    finally:
        conn.close()


def get_session(database, code):
    conn = connect(database)
    try:
        return conn.execute(
            "SELECT * FROM sessions WHERE code = ? COLLATE NOCASE", (code,)
        ).fetchone()
    finally:
        conn.close()
