#!/bin/zsh
set -eu
cd "${0:A:h:h}"
umask 077
source desktop/voice-env.zsh
export PARLEO_HOST=parleo-practice.parleo.workers.dev
export PARLEO_GATE="$(.venv/bin/python -c 'import json;print(json.load(open("private/mobile/gateway.json"))["PARLEO_GATE"])')"
exec .venv/bin/python -m uvicorn online:app --host 127.0.0.1 --port 8768 --no-proxy-headers --no-access-log
