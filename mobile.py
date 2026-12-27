"""Private HTTPS ingress behind Tailscale Serve only."""
import os
from fastapi import FastAPI, Request
from fastapi.responses import Response
from study import app as study

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def restrict(request: Request, call_next):
    headers = request.headers
    host = os.getenv("PARLEO_HOST")
    user = os.getenv("PARLEO_OWNER")
    if (not host or not user or headers.get("host") != host
            or headers.getlist("tailscale-user-login") != [user]
            or headers.get("origin", "https://" + host) != "https://" + host
            or headers.get("sec-fetch-site","none") not in ("none","same-origin")):
        return Response(status_code=403)
    response = await call_next(request)
    if request.url.path in ("/", "/learner", "/learner/history"):
        import logging
        logging.getLogger("uvicorn.error").info("Private request %s %s %s", request.method, request.url.path, response.status_code)
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cache-Control"] = "private, no-store"
    return response


app.mount("/", study)
