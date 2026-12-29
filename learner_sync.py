"""Single-owner deployment. Resolve the learner on the server only."""
import chat_images
from contextlib import closing
import json
import os
import hashlib
import sqlite3
from pathlib import Path
from typing import Literal
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

router = APIRouter(prefix="/learner")
database = Path(__file__).parent / "private" / "learner.sqlite3"


class Position(BaseModel):
    volume: str = Field(min_length=1, max_length=256)
    unit: str = Field(min_length=1, max_length=256)
    number: str = Field(min_length=1, max_length=256)


class Snapshot(BaseModel):
    revision: int = Field(ge=0)
    position: Position | None
    wordBank: list[tuple[str, Literal["studied", "master", "revise"]]] = Field(max_length=50000)


def owner(request):
    if request.headers.get("x-parleo") != "sync" or request.headers.get("sec-fetch-site","same-origin") != "same-origin":
        raise HTTPException(403)
    if not getattr(request.state, "trusted_ingress", False) and request.url.hostname not in {"127.0.0.1","localhost","::1","testserver"}:
        if not os.getenv("PARLEO_OWNER") or request.headers.get("tailscale-user-login") != os.getenv("PARLEO_OWNER"):
            raise HTTPException(403)
    return getattr(request.state, "profile", "personal")


@router.get("")
@router.put("")
def exchange(request: Request, data: Snapshot | None = None):
    learner = owner(request)
    database.parent.mkdir(exist_ok=True)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS snapshots (learner TEXT, revision INTEGER, body TEXT, PRIMARY KEY(learner,revision))")
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT revision,body FROM snapshots WHERE learner=? ORDER BY revision DESC LIMIT 1", (learner,)).fetchone()
        revision, body = row or (0, '{"position":null,"wordBank":[]}')
        if request.method == "PUT":
            if not data or len(dict(data.wordBank)) != len(data.wordBank) or any(not w or len(w)>512 for w,_ in data.wordBank):
                raise HTTPException(422)
            if data.revision != revision:
                raise HTTPException(409)
            revision += 1
            body = data.model_dump_json(exclude={"revision"})
            db.execute("INSERT INTO snapshots VALUES (?,?,?)", (learner,revision,body))
    return JSONResponse(dict(json.loads(body), revision=revision),headers={"Cache-Control":"no-store"})


class HistoryChanges(BaseModel):
    revision: int = Field(ge=0)
    changes: dict[str, dict | None]


def extends_scope(previous, incoming):
    """Only advance selection when the server edit is a known ancestor."""
    before = previous.get("scopeEdits")
    after = incoming.get("scopeEdits")
    if not (isinstance(before, list) and before and isinstance(after, list)
            and 1 < len(after) <= 16 and before[-1] in after[:-1]
            and all(isinstance(edit, str) for edit in after)
            and len(set(after)) == len(after)):
        return False
    fields = {"scopeEdits", "scope", "selection", "contextStart"}
    return all(previous.get(k) == incoming.get(k) for k in (previous.keys() | incoming.keys()) - fields)


def extends_tutorial(previous, incoming):
    """Accept an in-flight update only when it preserves the entire saved attempt prefix."""
    if previous.get("type") != "tutorial" or incoming.get("type") != "tutorial":
        return False
    before, after = previous.get("version"), incoming.get("version")
    if type(before) is not int or type(after) is not int or after <= before:
        return False
    if previous.get("phase") == "done" and incoming.get("phase") != "done":
        return False
    if any(incoming.get(k) != previous.get(k) for k in ("created","source","title")):
        return False
    if previous.get("notedAt",0) != incoming.get("notedAt",0) and "notedAt" in previous:
        return False
    for key in ("items","attempts"):
        old, new = previous.get(key), incoming.get(key)
        if not isinstance(old,list) or not isinstance(new,list) or new[:len(old)] != old:
            return False
    return True


@router.post("/history")
def history(request: Request, data: HistoryChanges):
    """Merge changed entities only. Deletions win over stale offline copies."""
    profile = owner(request)
    identity = database.parent / "mobile" / "owner"
    login = identity.read_text().strip() if identity.exists() else "personal"
    if not login or (os.getenv("PARLEO_OWNER") and os.getenv("PARLEO_OWNER") != login):
        raise HTTPException(403)
    learner = hashlib.sha256(login.encode()).hexdigest() if profile == "personal" else profile
    for key, item in data.changes.items():
        kind, _, identifier = key.partition(":")
        if (kind not in ("thread", "message", "result") or not identifier
                or identifier in ("__proto__", "constructor", "prototype")
                or (item is not None and item.get("id") != identifier)):
            raise HTTPException(422)
    database.parent.mkdir(exist_ok=True)
    with closing(sqlite3.connect(database)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("""CREATE TABLE IF NOT EXISTS history (
            learner TEXT, key TEXT, revision INTEGER, body TEXT,
            PRIMARY KEY (learner,key))""")
        latest = db.execute("SELECT COALESCE(MAX(revision),0) FROM history WHERE learner=?",
                            (learner,)).fetchone()[0]
        if data.revision > latest:
            raise HTTPException(409, "History database changed")
        revision = latest + 1
        added, removed = set(), set()
        for key, item in data.changes.items():
            row = db.execute("SELECT revision,body FROM history WHERE learner=? AND key=?",
                             (learner,key)).fetchone()
            if row and row[1] is None:
                continue
            if row and item is not None and row[0] > data.revision:
                previous = json.loads(row[1])
                # A queued answer can arrive after its pending message was uploaded.
                completed = ("answer", "resultId")
                progress = ((key.startswith("result:") and extends_tutorial(previous, item))
                            or (key.startswith("thread:") and extends_scope(previous, item)))
                if not progress and not (key.startswith("message:") and previous.get("run") == item.get("run")
                        and not any(k in previous for k in completed)
                        and any(k in item for k in completed)):
                    continue
            if key.startswith("message:"):
                before = chat_images.references(json.loads(row[1])) if row else set()
                after = chat_images.references(item)
                added.update(after - before)
                removed.update(before - after)
            body = None if item is None else json.dumps(item, ensure_ascii=False)
            db.execute("INSERT OR REPLACE INTO history VALUES (?,?,?,?)", (learner,key,revision,body))
            latest = revision
        chat_images.reconcile(db,database,learner,profile,added,removed)
        changes = {key: json.loads(body) if body else None for key,body in db.execute(
            "SELECT key,body FROM history WHERE learner=? AND revision>? ORDER BY revision,rowid",
            (learner,data.revision))}
    return JSONResponse({"revision":latest,"changes":changes},headers={"Cache-Control":"no-store"})


class Language(BaseModel):
    language: Literal["en", "zh-CN"]


def language_for(profile, value=None):
    with closing(sqlite3.connect(database)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS languages(profile TEXT PRIMARY KEY, language TEXT)")
        if value:
            db.execute("INSERT OR REPLACE INTO languages VALUES (?,?)",(profile,value))
        row = db.execute("SELECT language FROM languages WHERE profile=?",(profile,)).fetchone()
        return row[0] if row else "en"


@router.get("/language")
@router.put("/language")
def language(request: Request, data: Language | None = None):
    profile = owner(request)
    return {"language":language_for(profile,data.language if request.method=="PUT" and data else None)}
