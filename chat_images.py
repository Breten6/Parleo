"""Private Chat screenshots, independent of the size of the history payload."""
from contextlib import closing
from pathlib import Path
import re
import secrets
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
import time

from fastapi import HTTPException, Request, Response


def path(database: Path):
    return database.with_name("chat_images.sqlite3")


def account(request: Request):
    profile = getattr(request.state, "profile", "personal")
    if (request.headers.get("sec-fetch-site", "same-origin") != "same-origin"
            or request.headers.get("x-profile", profile) != profile
            or request.method != "GET" and request.headers.get("x-parleo") != "chat"):
        raise HTTPException(403)
    return profile


def is_webp(data):
    return (data[:4] == b"RIFF" and data[8:12] == b"WEBP"
            and data[12:16] in (b"VP8 ", b"VP8L", b"VP8X")
            and int.from_bytes(data[4:8], "little") + 8 == len(data))


def preview(data):
    # Vision has already checked dimensions and decoded the input.
    with TemporaryDirectory() as folder:
        source = Path(folder) / "source"
        target = Path(folder) / "preview.jpg"
        source.write_bytes(data)
        try:
            subprocess.run(["/usr/bin/sips", "-Z", "400", "-s", "format", "jpeg",
                            str(source), "--out", str(target)], capture_output=True, check=True, timeout=10)
            return target.read_bytes()
        except (OSError, subprocess.SubprocessError) as exc:
            raise HTTPException(503, "Preview unavailable") from exc


def stage(database, profile, data):
    thumb = preview(data)
    key = secrets.token_hex(16)
    file = path(database)
    file.parent.mkdir(exist_ok=True)
    file.touch(mode=0o600, exist_ok=True)
    with closing(sqlite3.connect(file)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS images(
            profile TEXT, id TEXT, original BLOB, thumbnail BLOB, expires INTEGER,
            PRIMARY KEY(profile,id))""")
        now = int(time.time())
        db.execute("DELETE FROM images WHERE expires <= ?", (now,))
        size = db.execute("SELECT coalesce(sum(length(original)),0) FROM images WHERE profile=?", (profile,)).fetchone()[0]
        if size + len(data) > 512 * 1024 * 1024:
            raise HTTPException(507, "Screenshot storage full")
        db.execute("INSERT INTO images VALUES (?,?,?,?,?)", (profile,key,data,thumb,now+86400))
    return key


def access(database, request, key, thumbnail=False):
    profile = account(request)
    if not re.fullmatch("[a-f0-9]{32}", key) or not path(database).is_file():
        raise HTTPException(404)
    with closing(sqlite3.connect(path(database))) as db, db:
        if request.method == "DELETE":
            db.execute("DELETE FROM images WHERE profile=? AND id=? AND expires IS NOT NULL", (profile,key))
            return Response(status_code=204)
        field = "thumbnail" if thumbnail else "original"
        row = db.execute(f"SELECT {field} FROM images WHERE profile=? AND id=? AND (expires IS NULL OR expires>?)",
                         (profile,key,int(time.time()))).fetchone()
    if not row:
        raise HTTPException(404)
    return Response(row[0], media_type="image/webp" if is_webp(row[0]) else "image/png" if row[0].startswith(b"\x89PNG") else "image/jpeg",
                    headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",
                             "Cross-Origin-Resource-Policy":"same-origin","Content-Security-Policy":"default-src 'none'"})


def references(item):
    images = (item or {}).get("images")
    if not isinstance(images, list):
        return set()
    return {img["id"] for img in images[:4] if isinstance(img,dict)
            and isinstance(img.get("id"),str) and re.fullmatch("[a-f0-9]{32}",img["id"])}


def reconcile(db, database, learner, profile, added, removed):
    """Bind or release originals atomically with accepted history changes, including re-edits."""
    if not (added or removed) or not path(database).is_file():
        return
    db.execute("ATTACH DATABASE ? AS media", (str(path(database)),))
    for key in added:
        db.execute("UPDATE media.images SET expires=NULL WHERE profile=? AND id=?", (profile,key))
    for key in removed - added:
        db.execute("""DELETE FROM media.images WHERE profile=? AND id=? AND NOT EXISTS (
            SELECT 1 FROM history WHERE learner=? AND key LIKE 'message:%' AND instr(body,?)>0
        )""", (profile,key,learner,key))
