"""Single-owner deployment. Resolve the learner on the server only."""
from contextlib import closing
import json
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
    return "personal"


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
