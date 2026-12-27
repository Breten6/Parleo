"""Opt-in Google Cloud TTS. Only the selected French text leaves the device."""
from array import array
import base64
import io
import os
import wave
import sqlite3
import subprocess
from threading import Lock
import time
from contextlib import closing
from pathlib import Path

import httpx
from fastapi import HTTPException, Response


ledger = Path(__file__).resolve().parent / "private" / "speech_usage.sqlite3"
LIMIT = 500_000
WINDOW = 32 * 86400


def reserve(characters):
    """Serialize desktop and mobile reservations. Never refund ambiguous failures."""
    try:
        ledger.parent.mkdir(exist_ok=True)
        with closing(sqlite3.connect(ledger)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("CREATE TABLE IF NOT EXISTS usage (hour INTEGER PRIMARY KEY, amount INTEGER NOT NULL)")
            hour = int(time.time()) // 3600
            used = db.execute("SELECT COALESCE(SUM(amount),0) FROM usage WHERE hour >= ?",
                              (hour - WINDOW // 3600,)).fetchone()[0]
            if used + characters > LIMIT:
                raise HTTPException(429, "Local speech limit reached",
                                    headers={"X-Parleo-Speech": "limit"})
            if characters:
                db.execute("INSERT INTO usage VALUES (?,?) ON CONFLICT(hour) DO UPDATE SET amount=amount+excluded.amount",
                           (hour, characters))
            return LIMIT - used - characters
    except (OSError, sqlite3.Error) as exc:
        raise HTTPException(503, "Speech ledger unavailable") from exc


_refresh = Lock()
_cached = None


def configured():
    return bool(os.getenv("PARLEO_GOOGLE_PROJECT") and
                (os.getenv("PARLEO_GCLOUD") or os.getenv("PARLEO_GOOGLE_TOKEN")))


def access_token():
    global _cached
    cli = os.getenv("PARLEO_GCLOUD")
    if not cli:
        return os.environ["PARLEO_GOOGLE_TOKEN"]
    with _refresh:
        if _cached and time.monotonic() < _cached[1]:
            return _cached[0]
        try:
            token = subprocess.run([cli, "auth", "print-access-token", "--quiet"],
                                   capture_output=True, text=True, timeout=20, check=True).stdout.strip()
        except (OSError, subprocess.SubprocessError):
            raise HTTPException(503, "Google login unavailable") from None
        if not token:
            raise HTTPException(503, "Google login unavailable")
        _cached = (token, time.monotonic() + 300)
        return token


def synthesize(text, voice):
    # Chirp can return a valid 200 ms WAV containing only faint breath noise.
    try:
        return _render(text, voice)
    except WeakClip:
        if text.isalpha() and len(text)<=12:
            return _render(text[0].upper()+text[1:]+".", voice)
        raise


class WeakClip(ValueError):
    pass


def _render(text, voice):
    if not configured():
        raise HTTPException(503, "Google voice not configured")
    reserve(len(text))
    with httpx.Client(timeout=35, trust_env=False) as client:
        response = client.post(
            "https://texttospeech.googleapis.com/v1/text:synthesize",
            headers={"Authorization": "Bearer " + access_token(),
                     "x-goog-user-project": os.environ["PARLEO_GOOGLE_PROJECT"]},
            json={"input": {"text": text},
                  "voice": {"languageCode": voice[:5], "name": voice},
                  "audioConfig": {"audioEncoding": "LINEAR16"}},
        )
    if response.status_code == 401:
        global _cached
        _cached = None
    raw = base64.b64decode(response.raise_for_status().json()["audioContent"], validate=True)
    with wave.open(io.BytesIO(raw)) as audio:
        frames = audio.readframes(audio.getnframes())
        if audio.getsampwidth()!=2 or not frames:
            raise WeakClip("Missing PCM audio")
        peak = max(map(abs,array("h",frames)))
        if not peak or (audio.getnframes() <= audio.getframerate()*0.25 and peak < 1200):
            raise WeakClip("Short, low-level speech response")
    return Response(raw, media_type="audio/wav", headers={"Cache-Control": "no-store"})


def archive():
    path = ledger.with_name("speech_archive.sqlite3")
    path.parent.mkdir(exist_ok=True)
    db = sqlite3.connect(path, timeout=60)
    path.chmod(0o600)
    db.execute("""CREATE TABLE IF NOT EXISTS recordings (
        id INTEGER PRIMARY KEY AUTOINCREMENT, profile TEXT, voice TEXT, phrase TEXT,
        created INTEGER, audio BLOB, UNIQUE(profile,voice,phrase))""")
    return db


def today():
    return time.strftime("%Y-%m-%d")


def approved(profile, grant=False):
    ledger.parent.mkdir(exist_ok=True)
    with closing(sqlite3.connect(ledger)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS reminders(profile TEXT PRIMARY KEY, day TEXT)")
        day = today()
        if grant:
            db.execute("INSERT OR REPLACE INTO reminders VALUES (?,?)",(profile,day))
        return bool(db.execute("SELECT 1 FROM reminders WHERE profile=? AND day=?",(profile,day)).fetchone())


def recorded_speech(profile, text, voice, consent=False, daily=False):
    # Serialize cache misses across the desktop and private ingress processes.
    with closing(archive()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        key = (profile,voice,text)
        row = db.execute("SELECT audio FROM recordings WHERE profile=? AND voice=? AND phrase=?",key).fetchone()
        if row:
            return Response(row[0],media_type="audio/wav",headers={"X-Parleo-Speech":"saved"})
        if not consent and not approved(profile):
            raise HTTPException(403,"Confirm Google speech first",headers={"X-Parleo-Speech":"confirm"})
        if consent and daily:
            approved(profile,grant=True)
        result = synthesize(text,voice)
        db.execute("INSERT INTO recordings(profile,voice,phrase,created,audio) VALUES(?,?,?,?,?)",
                   (*key,int(time.time()),result.body))
        return result
