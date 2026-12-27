"""Authenticated ingress for the existing study application."""
import os
import secrets

from fastapi import FastAPI, Request, Response
from study import app as study

app = FastAPI(openapi_url=None)


@app.middleware("http")
async def ingress(request: Request, call_next):
    host = os.environ.get("PARLEO_HOST", "")
    secret = os.environ.get("PARLEO_GATE", "")
    headers = request.headers
    if (not host or len(secret) < 48 or
            not secrets.compare_digest(headers.get("x-parleo-gate", "").encode(), secret.encode())
            or headers.get("origin", "https://" + host) != "https://" + host
            or request.method not in ("GET", "HEAD") and headers.get("origin") != "https://" + host):
        return Response(status_code=403)
    request.scope["headers"] = [
        (k, v) for k, v in request.scope["headers"]
        if k not in (b"host", b"x-parleo-gate", b"tailscale-user-login")
    ] + [(b"host", host.encode())]
    request.scope["scheme"] = "https"
    request.state.trusted_ingress = True
    response = await call_next(request)
    response.headers.update({"Cache-Control": "private, no-store",
                             "X-Frame-Options": "SAMEORIGIN",
                             "X-Content-Type-Options": "nosniff",
                             "Referrer-Policy": "same-origin"})
    return response


app.mount("/", study)
