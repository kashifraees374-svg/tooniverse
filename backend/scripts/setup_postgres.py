"""Create a dedicated TOONIVERSE role and database, using a private administrator prompt."""
from pathlib import Path
from getpass import getpass
from urllib.parse import quote
import secrets
import sys
import psycopg
from psycopg import sql
from dotenv import set_key
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from app import db
DB_NAME="tooniverse"
DB_USER="tooniverse_app"
print("TOONIVERSE PostgreSQL setup. This will create only tooniverse and tooniverse_app.")
password=getpass("Enter the local PostgreSQL postgres administrator password: ")
try:
    with psycopg.connect(host="127.0.0.1",port=5432,dbname="postgres",user="postgres",password=password,autocommit=True,connect_timeout=5) as admin:
        if admin.execute("SELECT 1 FROM pg_database WHERE datname=%s",(DB_NAME,)).fetchone() or admin.execute("SELECT 1 FROM pg_roles WHERE rolname=%s",(DB_USER,)).fetchone():
            raise SystemExit("A database or role of this name already exists. Nothing changed.")
        app_password=secrets.token_urlsafe(36)
        admin.execute(sql.SQL("CREATE ROLE {} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD {}").format(sql.Identifier(DB_USER),sql.Literal(app_password)))
        try:
            admin.execute(sql.SQL("CREATE DATABASE {} OWNER {}").format(sql.Identifier(DB_NAME),sql.Identifier(DB_USER)))
        except psycopg.Error:
            admin.execute(sql.SQL("DROP ROLE {}").format(sql.Identifier(DB_USER)))
            raise
    url=f"postgresql://{DB_USER}:{quote(app_password,safe='')}@127.0.0.1:5432/{DB_NAME}"
    set_key(str(db.BACKEND/".env"),"DATABASE_URL",url)
    db.initialize()
    print("SUCCESS: PostgreSQL database and dedicated role created; schema initialized.")
except psycopg.Error:
    print("PostgreSQL setup could not finish. Check your password and local server. No unrelated databases were changed.")
input("Press Enter to close this window.")
