"""Opt-in Google Cloud TTS. Only the selected French text leaves the device."""
import base64
import io
import os
import wave

import httpx
from fastapi import HTTPException, Response


def configured():
    return bool(os.getenv("PARLEO_GOOGLE_TOKEN") and os.getenv("PARLEO_GOOGLE_PROJECT"))


def synthesize(text, voice):
    if not configured():
        raise HTTPException(503, "Google voice not configured")
    with httpx.Client(timeout=35, trust_env=False) as client:
        response = client.post(
            "https://texttospeech.googleapis.com/v1/text:synthesize",
            headers={"Authorization": "Bearer " + os.environ["PARLEO_GOOGLE_TOKEN"],
                     "x-goog-user-project": os.environ["PARLEO_GOOGLE_PROJECT"]},
            json={"input": {"text": text},
                  "voice": {"languageCode": voice[:5], "name": voice},
                  "audioConfig": {"audioEncoding": "LINEAR16"}},
        )
    raw = base64.b64decode(response.raise_for_status().json()["audioContent"], validate=True)
    with wave.open(io.BytesIO(raw)) as audio:
        if not any(audio.readframes(audio.getnframes())):
            raise ValueError("Empty audio")
    return Response(raw, media_type="audio/wav", headers={"Cache-Control": "no-store"})
