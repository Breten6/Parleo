"""Owner-only, short-lived request summaries. Never capture request bodies or identities."""
from collections import deque
from secrets import token_hex
from time import monotonic, time

from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse


ROUTES = frozenset({
    "/tutor/catalog", "/tutor/reply", "/reader/speech", "/reader/ipa", "/reader/translation",
    "/reader/cards/notes", "/reader/morphology", "/slides/ocr", "/chat/images", "/listening", "/learner", "/learner/history",
})


# Only static categories may leave the server. Never copy a rule, prompt or model reply.
TEACHING_ROUTES = frozenset({
    "source.book", "source.personal", "source.inference", "grammar.repair",
    "grammar.possessive", "grammar.mass", "grammar.negation", "correction",
    "continuation", "explanation", "general", "teaching.rejected",
})


def install(app):
    events = deque(maxlen=150)

    @app.get("/account/diagnostics")
    async def diagnostics(request: Request):
        if (getattr(request.state, "profile", None) != "personal"
                or request.headers.get("x-parleo") != "account"
                or request.headers.get("sec-fetch-site", "same-origin") != "same-origin"):
            raise HTTPException(403)
        recent = [event for event in events if event["at"] >= (time() - 1800) * 1000]
        return JSONResponse(recent, headers={"Cache-Control": "private, no-store"})

    @app.middleware("http")
    async def trace(request: Request, call_next):
        path = request.url.path
        if path not in ROUTES or getattr(request.state, "profile", None) != "personal":
            return await call_next(request)
        start = monotonic()
        event = {"id": token_hex(6), "route": path, "status": 500}
        try:
            response = await call_next(request)
            response.headers["X-Parleo-Trace"] = event["id"]
            event["status"] = response.status_code
            speech = response.headers.get("X-Parleo-Speech")
            if speech in ("limit", "saved", "confirm"):
                event["speech"] = speech
            return response
        finally:
            event.update(ms=round((monotonic() - start) * 1000), at=round(time() * 1000))
            if getattr(request.state, "engine", None) == "reference" or path=="/reader/morphology":
                event["engine"] = "reference"
            policy = getattr(request.state, "teaching_policy", "")
            if policy in TEACHING_ROUTES:
                event["teachingPolicy"] = policy
            elif policy.startswith("grammar."):
                event["teachingPolicy"] = "grammar"
            if profile := getattr(request.state, "model_profile", None):
                event["modelProfile"] = profile
            if getattr(request.state, "repeated", False):
                event["repeatedDraft"] = True
            events.append(event)
