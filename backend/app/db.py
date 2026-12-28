"""Small, portable SQL repository. PostgreSQL for deployment; SQLite for local play."""
from contextlib import contextmanager
from pathlib import Path
import os
import sqlite3
from dotenv import dotenv_values

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent

def settings():
    return {**dotenv_values(BACKEND / ".env"), **os.environ}

def database_url():
    return settings().get("DATABASE_URL", "").strip()

def sqlite_path():
    return Path(settings().get("TOONIVERSE_SQLITE_PATH") or BACKEND / "data" / "tooniverse.sqlite3")

class Connection:
    def __init__(self, raw, postgres):
        self.raw, self.postgres = raw, postgres
    def execute(self, query, parameters=()):
        return self.raw.execute(query.replace("?", "%s") if self.postgres else query, parameters)

@contextmanager
def connection():
    url=database_url()
    if url:
        import psycopg
        from psycopg.rows import dict_row
        raw=psycopg.connect(url, row_factory=dict_row, connect_timeout=5)
    else:
        path=sqlite_path()
        path.parent.mkdir(parents=True,exist_ok=True)
        raw=sqlite3.connect(path, timeout=10)
        raw.row_factory=sqlite3.Row
        raw.execute("PRAGMA foreign_keys=ON")
        raw.execute("PRAGMA journal_mode=WAL")
    try:
        yield Connection(raw, bool(url))
        raw.commit()
    except BaseException:
        raw.rollback()
        raise
    finally:
        raw.close()

SCHEMA = [
"""CREATE TABLE IF NOT EXISTS players (
    id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
    created_at BIGINT NOT NULL
)""",
"""CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL
)""",
"""CREATE TABLE IF NOT EXISTS favorites (
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    game_id TEXT NOT NULL, PRIMARY KEY(player_id, game_id)
)""",
"""CREATE TABLE IF NOT EXISTS progress (
    player_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    game_id TEXT NOT NULL, highest_level INTEGER NOT NULL, best_score INTEGER NOT NULL,
    completed INTEGER NOT NULL, updated_at BIGINT NOT NULL,
    PRIMARY KEY(player_id, game_id)
)""",
"CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at)",
]

def initialize():
    with connection() as conn:
        for statement in SCHEMA:
            conn.execute(statement)
