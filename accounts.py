"""Private household profiles backed by the local learner database."""
import diagnostics
import hashlib
import os
import re
import secrets
import sqlite3
import subprocess
import time
from contextlib import closing
from pathlib import Path

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, Response
from starlette.concurrency import run_in_threadpool
import learner_sync

ROOT = Path(__file__).resolve().parent
TTL = 30 * 86400
TEMPORARY_TTL = 12 * 3600
COOKIE = "parleo_session"


def release_version():
    """Count production changes once per process, excluding test and documentation commits."""
    try:
        build = subprocess.check_output(
            ["git", "rev-list", "--first-parent", "--count", "HEAD", "--", ".",
             ":!*.md", ":!tests/**"], cwd=ROOT, timeout=3, text=True,
            stderr=subprocess.DEVNULL).strip()
        return f"v0.1.{int(build)}"
    except (OSError, ValueError, subprocess.SubprocessError):
        return "v0.1-local"


VERSION = release_version()


def versioned_page(name):
    return (ROOT / name).read_text().replace("__PARLEO_VERSION__", VERSION)


def digest(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**15, r=8, p=3, maxmem=67108864)


def provision(name, password):
    path = learner_sync.database
    path.parent.mkdir(exist_ok=True)
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE accounts(name TEXT PRIMARY KEY, salt BLOB, digest BLOB, profile TEXT UNIQUE)")
        db.execute("CREATE TABLE sessions(token TEXT PRIMARY KEY, name TEXT, expires INTEGER)")
        db.execute("CREATE TABLE attempts(at INTEGER)")
        salt = secrets.token_bytes(16)
        db.execute("INSERT INTO accounts VALUES(?,?,?,?)", (name, salt, digest(password,salt), "personal"))
    path.chmod(0o600)


def token_hash(request):
    return hashlib.sha256(request.cookies.get(COOKIE,"").encode()).hexdigest()


def current(request):
    with closing(sqlite3.connect(learner_sync.database)) as db:
        return db.execute("""SELECT name,profile FROM sessions JOIN accounts USING(name)
            WHERE token=? AND expires>?""", (token_hash(request), time.time())).fetchone()


def authenticate(request, mode, fields):
    remember = fields.get("remember", True)
    if not isinstance(remember, bool):
        raise HTTPException(400)
    lifetime = TTL if remember else TEMPORARY_TTL
    name = fields.get("name","")
    password = fields.get("password","")
    proof = fields.get("invite","") if mode == "register" else password
    if not all(isinstance(v,str) and len(v)<=256 for v in (name,password,proof)):
        raise HTTPException(400)
    name = name.strip().lower()
    if not re.fullmatch("[a-z0-9_-]{3,32}",name) or len(password)<10:
        raise HTTPException(400)
    with closing(sqlite3.connect(learner_sync.database)) as db, db:
        now = int(time.time())
        db.execute("BEGIN IMMEDIATE")
        db.execute("DELETE FROM attempts WHERE at<?",(now-60,))
        if db.execute("SELECT COUNT(*) FROM attempts").fetchone()[0]>=8:
            raise HTTPException(429)
        attempt = db.execute("INSERT INTO attempts VALUES(?)",(now,)).lastrowid
        db.commit()
        if mode == "login":
            row = db.execute("SELECT salt,digest FROM accounts WHERE name=?", (name,)).fetchone()
            actual = digest(password, row[0] if row else bytes(16))
            if not row or not secrets.compare_digest(actual, row[1]):
                raise HTTPException(401)
        else:
            db.execute("BEGIN IMMEDIATE")
            db.execute(INVITES)
            key = hashlib.sha256(proof.strip().encode()).hexdigest()
            if db.execute("DELETE FROM invites WHERE token=? AND expires>?", (key, time.time())).rowcount != 1:
                raise HTTPException(401)
            salt = secrets.token_bytes(16)
            try:
                db.execute("INSERT INTO accounts VALUES(?,?,?,?)",(name,salt,digest(password,salt),secrets.token_hex(16)))
            except sqlite3.IntegrityError:
                raise HTTPException(409)
        db.execute("DELETE FROM attempts WHERE rowid=?",(attempt,))
        db.execute("DELETE FROM sessions WHERE expires<=? OR token=?",(now,token_hash(request)))
        token = secrets.token_urlsafe(32)
        db.execute("INSERT INTO sessions VALUES(?,?,?)",(hashlib.sha256(token.encode()).hexdigest(),name,now+lifetime))
    response = JSONResponse({"name":name})
    response.set_cookie(COOKIE,token,max_age=TTL if remember else None,httponly=True,samesite="strict",
                        secure=request.url.hostname not in ("localhost","127.0.0.1","testserver","::1"))
    return response


INVITES = "CREATE TABLE IF NOT EXISTS invites(token TEXT PRIMARY KEY, expires INTEGER)"


def protect(core):
    app = FastAPI(openapi_url=None)
    diagnostics.install(app)
    login_page = versioned_page("login.html").replace("<html ", "<html data-session-options ", 1)

    @app.middleware("http")
    async def gate(request: Request, call_next):
        path = request.url.path
        host = os.getenv("PARLEO_HOST")
        if request.url.hostname not in ("127.0.0.1","localhost","::1","testserver") and request.url.hostname != host:
            return Response(status_code=403)
        if path.startswith("/study/") and path.lower().endswith(".html"):
            return Response(status_code=404)
        public = ("/account/login","/account/register","/account/logout","/health")
        if request.method not in ("HEAD","GET"):
            if request.headers.get("sec-fetch-site","same-origin")!="same-origin":
                return Response(status_code=403)
            if path in public and request.headers.get("x-parleo")!="account":
                return Response(status_code=403)
        if path not in public:
            user = await run_in_threadpool(current,request)
            if not user:
                if path=="/":
                    headers = {"Cache-Control":"no-store","X-Frame-Options":"DENY"}
                    # A Strict cookie may be withheld on the initial external navigation.
                    page = login_page
                    if request.headers.get("sec-fetch-site") == "cross-site":
                        page = page.replace("<html ", "<html data-resume ", 1)
                    return HTMLResponse(page, headers=headers)
                return Response(status_code=401)
            request.state.profile = user[1]
            if path.startswith("/learner") and request.headers.get("x-profile")!=user[1]:
                return Response(status_code=403)
            if path=="/":
                language = await run_in_threadpool(learner_sync.language_for,user[1])
                html = versioned_page("web/index.html").replace("<html ",f'<html data-language="{language}" data-profile="{user[1]}" data-name="{user[0]}" ',1)
                return HTMLResponse(html,headers={"Cache-Control":"no-store","X-Frame-Options":"DENY"})
        response = await call_next(request)
        response.headers["Cache-Control"]="private, no-store"
        return response

    @app.get("/health")
    def health():
        return {"title":"Parléo Study", "version":VERSION}

    @app.get("/account/session")
    def session():
        return Response(status_code=204)

    @app.post("/account/logout")
    def logout(request: Request):
        with closing(sqlite3.connect(learner_sync.database)) as db, db:
            db.execute("DELETE FROM sessions WHERE token=?",(token_hash(request),))
        response = Response(status_code=204)
        response.delete_cookie(COOKIE)
        return response

    @app.post("/account/invite")
    def invite(request: Request):
        if request.state.profile != "personal" or request.headers.get("x-parleo") != "account":
            raise HTTPException(403)
        code = secrets.token_urlsafe(18)
        now = int(time.time())
        with closing(sqlite3.connect(learner_sync.database)) as db, db:
            db.execute(INVITES)
            db.execute("DELETE FROM invites WHERE expires<=?", (now,))
            db.execute("INSERT INTO invites VALUES (?,?)",
                       (hashlib.sha256(code.encode()).hexdigest(), now + 86400))
        return {"code": code}

    @app.post("/account/{mode}")
    async def login(request: Request, mode: str):
        if mode not in ("login","register") or len(await request.body())>4096:
            raise HTTPException(400)
        try:
            fields = await request.json()
        except ValueError:
            raise HTTPException(400)
        if not isinstance(fields,dict):
            raise HTTPException(400)
        return await run_in_threadpool(authenticate,request,mode,fields)

    app.mount("/",core)
    return app

if __name__ == "__main__":
    import getpass
    name = input("Owner username: ").strip().lower()
    password = getpass.getpass("Owner password: ")
    if not re.fullmatch("[a-z0-9_-]{3,32}",name) or not 10<=len(password)<=256:
        raise SystemExit("Invalid username or password length")
    provision(name,password)
