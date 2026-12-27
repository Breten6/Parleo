#!/bin/zsh
set -eu
cd "${0:A:h:h}"
umask 077
source desktop/voice-env.zsh
dir="$PWD/private/mobile"
export PARLEO_HOST="$(head -1 "$dir/identity")"
export PARLEO_OWNER="$(tail -1 "$dir/identity")"
[[ "$PARLEO_HOST" == *.ts.net && -n "$PARLEO_OWNER" && "$PARLEO_OWNER" == "$(cat "$dir/owner")" ]] || exit 1
exec .venv/bin/python -m uvicorn mobile:app --host 127.0.0.1 --port 8767 --no-proxy-headers --no-access-log
