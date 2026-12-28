"""TOONIVERSE API: catalogue, account sessions, saved library and personal progress."""
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated
from urllib.parse import urlsplit
import json
import secrets
import time
from uuid import uuid4
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from app import db, security

CATALOGUE=json.loads((db.ROOT / "shared" / "catalog.json").read_text(encoding="utf-8"))
GAMES={g["id"]:g for g in CATALOGUE}
COOKIE="tooniverse_session"
auth_limit=security.RateLimiter()
DUMMY_PASSWORD=security.hash_password(secrets.token_urlsafe(32))

@asynccontextmanager
async def lifespan(app):
    db.initialize()
    yield

app=FastAPI(title="TOONIVERSE API",version="1.0.0",lifespan=lifespan)

@app.middleware("http")
async def same_origin(request:Request,call_next):
    if request.url.path.startswith("/api/") and request.method not in ("GET","HEAD","OPTIONS"):
        origin=request.headers.get("origin")
        if origin:
            parsed=urlsplit(origin)
            allowed={request.headers.get("host","")}
            if request.headers.get("host","").split(":")[0] in {"localhost","127.0.0.1"}:
                allowed.update({"localhost:5173","127.0.0.1:5173","localhost:8000","127.0.0.1:8000"})
            extra=db.settings().get("TOONIVERSE_ORIGIN","")
            if extra:
                allowed.add(urlsplit(extra).netloc)
            if parsed.scheme not in {"http","https"} or parsed.netloc not in allowed:
                return JSONResponse({"detail":"Cross-origin requests are blocked."},status_code=403)
    response=await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"]="no-store"
        response.headers["X-Content-Type-Options"]="nosniff"
    return response

@app.exception_handler(RequestValidationError)
async def validation_error(_request, _error):
    return JSONResponse({"detail":"Check the submitted fields and try again."},status_code=422)

class Credentials(BaseModel):
    username: Annotated[str,Field(min_length=3,max_length=24,pattern=r"^[a-zA-Z0-9_-]+$")]
    password: Annotated[str,Field(min_length=10,max_length=128)]

class Favorite(BaseModel):
    saved: bool

class Progress(BaseModel):
    highest_level: Annotated[int,Field(ge=0,le=1000)]
    best_score: Annotated[int,Field(ge=0,le=100000000)]
    completed: bool = False

def authenticate(request):
    token=request.cookies.get(COOKIE,"")
    if not token or len(token)>128 or not token.isascii():
        raise HTTPException(401,"Please sign in first.")
    with db.connection() as conn:
        row=conn.execute(
            "SELECT p.id,p.username FROM players p JOIN sessions s ON s.player_id=p.id WHERE s.token_hash=? AND s.expires_at>?",
            (security.hash_token(token),int(time.time()))
        ).fetchone()
    if not row:
        raise HTTPException(401,"Please sign in first.")
    return dict(row)

def session(response,player_id):
    token=secrets.token_urlsafe(32)
    now=int(time.time())
    with db.connection() as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at<=?",(now,))
        conn.execute("INSERT INTO sessions(token_hash,player_id,expires_at) VALUES(?,?,?)",
                     (security.hash_token(token),player_id,now+security.SESSION_SECONDS))
    response.set_cookie(COOKIE,token,max_age=security.SESSION_SECONDS,httponly=True,
                        secure=db.settings().get("TOONIVERSE_COOKIE_SECURE","false").lower()=="true",samesite="strict",path="/")

def check_rate(request):
    key=request.client.host if request.client else "local"
    if not auth_limit.allow(key):
        raise HTTPException(429,"Too many attempts. Please wait a minute.")

@app.get("/api/health")
def health():
    try:
        with db.connection() as conn: conn.execute("SELECT 1")
    except Exception:
        return JSONResponse({"status":"unavailable"},status_code=503)
    return {"status":"ok","service":"TOONIVERSE","database":"PostgreSQL" if db.database_url() else "SQLite"}

@app.get("/api/games")
def list_games(): return CATALOGUE

@app.get("/api/games/{game_id}")
def game_details(game_id:str):
    if game_id not in GAMES: raise HTTPException(404,"Game not found.")
    return GAMES[game_id]

@app.post("/api/auth/register",status_code=201)
def register(data:Credentials,request:Request,response:Response):
    check_rate(request)
    username=data.username.lower()
    player_id=uuid4().hex
    with db.connection() as conn:
        created=conn.execute(
            "INSERT INTO players(id,username,password_hash,created_at) VALUES(?,?,?,?) ON CONFLICT(username) DO NOTHING RETURNING id",
            (player_id,username,security.hash_password(data.password),int(time.time()))
        ).fetchone()
    if not created: raise HTTPException(409,"That username is already taken.")
    session(response,player_id)
    return {"id":player_id,"username":username}

@app.post("/api/auth/login")
def login(data:Credentials,request:Request,response:Response):
    check_rate(request)
    with db.connection() as conn:
        row=conn.execute("SELECT id,username,password_hash FROM players WHERE username=?",(data.username.lower(),)).fetchone()
    if not security.verify_password(data.password,row["password_hash"] if row else DUMMY_PASSWORD) or not row:
        raise HTTPException(401,"Incorrect username or password.")
    session(response,row["id"])
    return {"id":row["id"],"username":row["username"]}

@app.get("/api/auth/me")
def me(request:Request): return authenticate(request)

@app.post("/api/auth/logout")
def logout(request:Request,response:Response):
    token=request.cookies.get(COOKIE,"")
    if token and token.isascii() and len(token)<=128:
        with db.connection() as conn: conn.execute("DELETE FROM sessions WHERE token_hash=?",(security.hash_token(token),))
    response.delete_cookie(COOKIE,path="/")
    return {"status":"signed out"}

@app.get("/api/library")
def library(request:Request):
    player=authenticate(request)
    with db.connection() as conn:
        favorites=[r["game_id"] for r in conn.execute("SELECT game_id FROM favorites WHERE player_id=? ORDER BY game_id",(player["id"],))]
        progress={r["game_id"]:{k:r[k] for k in ("highest_level","best_score","completed")} for r in conn.execute(
            "SELECT game_id,highest_level,best_score,completed FROM progress WHERE player_id=?",(player["id"],))}
    return {"favorites":favorites,"progress":progress}

@app.put("/api/library/{game_id}")
def set_favorite(game_id:str,data:Favorite,request:Request):
    player=authenticate(request)
    if game_id not in GAMES: raise HTTPException(404,"Game not found.")
    with db.connection() as conn:
        if data.saved: conn.execute("INSERT INTO favorites(player_id,game_id) VALUES(?,?) ON CONFLICT DO NOTHING",(player["id"],game_id))
        else: conn.execute("DELETE FROM favorites WHERE player_id=? AND game_id=?",(player["id"],game_id))
    return {"saved":data.saved}

@app.put("/api/progress/{game_id}")
def save_progress(game_id:str,data:Progress,request:Request):
    player=authenticate(request)
    if game_id not in GAMES or GAMES[game_id]["status"]!="available": raise HTTPException(404,"Playable game not found.")
    game=GAMES[game_id]
    if data.highest_level>game["levels"] or data.best_score>game.get("maxScore",100000000):
        raise HTTPException(422,"Progress exceeds this game's limits.")
    if data.completed and data.highest_level != game["levels"]:
        raise HTTPException(422,"Completion requires all levels.")
    # Personal progress only; not trusted as competitive scores or payments.
    with db.connection() as conn:
        conn.execute("""INSERT INTO progress(player_id,game_id,highest_level,best_score,completed,updated_at)
            VALUES(?,?,?,?,?,?) ON CONFLICT(player_id,game_id) DO UPDATE SET
            highest_level=CASE WHEN excluded.highest_level>progress.highest_level THEN excluded.highest_level ELSE progress.highest_level END,
            best_score=CASE WHEN excluded.best_score>progress.best_score THEN excluded.best_score ELSE progress.best_score END,
            completed=CASE WHEN excluded.completed>progress.completed THEN excluded.completed ELSE progress.completed END,
            updated_at=excluded.updated_at""",
            (player["id"],game_id,data.highest_level,data.best_score,int(data.completed),int(time.time())))
    return {"status":"saved"}

# Serve the built site from the same origin in production (never expose project or private files).
DIST=db.ROOT / "dist"
if DIST.is_dir():
    if (DIST/"assets").is_dir(): app.mount("/assets",StaticFiles(directory=DIST/"assets"),name="assets")
    if (DIST/"art").is_dir(): app.mount("/art",StaticFiles(directory=DIST/"art"),name="art")
    @app.get("/{full_path:path}",include_in_schema=False)
    def site(full_path:str):
        if full_path.startswith("api/") or full_path=="api":
            raise HTTPException(404,"API route not found")
        return FileResponse(DIST/"index.html")
