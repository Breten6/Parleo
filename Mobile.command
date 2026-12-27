#!/bin/zsh
set -eu
cd "${0:A:h}"
source desktop/voice-env.zsh
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
umask 077
dir="$PWD/private/mobile"
mkdir -p "$dir"
chmod 700 "$dir"
ts() { tailscale --socket="$dir/tailscaled.sock" "$@"; }
if ! command -v tailscaled >/dev/null; then
  echo "Install Tailscale using brew install tailscale."
  exit 1
fi
if ts status --json >/dev/null 2>&1; then
  echo "The private node is already running. Check its terminal."
  exit 1
fi
tailscaled --tun=userspace-networking --statedir="$dir" --state="$dir/state" --socket="$dir/tailscaled.sock" >"$dir/daemon.log" 2>&1 &
daemon=$!
cleanup() {
  if [[ -n "${server:-}" ]]; then kill "$server" 2>/dev/null || true; fi
  kill "$daemon" 2>/dev/null || true
}
trap cleanup EXIT
for i in {1..30}; do
  [[ -S "$dir/tailscaled.sock" ]] && break
  sleep 0.3
done
ts up --hostname=parleo-private --accept-dns=false
ts status --json | .venv/bin/python -c '
import json,sys
data=json.load(sys.stdin)
node=data["Self"]
assert data["BackendState"]=="Running"
print(node["DNSName"].rstrip("."))
print(data["User"][str(node["UserID"])]["LoginName"])
' > "$dir/identity"
export PARLEO_HOST="$(head -1 "$dir/identity")"
export PARLEO_OWNER="$(tail -1 "$dir/identity")"
if [[ -f "$dir/owner" && "$(cat "$dir/owner")" != "$PARLEO_OWNER" ]]; then
  echo "The signed-in account does not match the personal library owner."
  exit 1
fi
[[ -n "$PARLEO_OWNER" && "$PARLEO_HOST" == *.ts.net ]] || exit 1
[[ -f "$dir/owner" ]] || print -r -- "$PARLEO_OWNER" > "$dir/owner"
.venv/bin/python -m uvicorn mobile:app --host 127.0.0.1 --port 8766 --no-proxy-headers --no-access-log 2>>"$dir/ingress.log" &
server=$!
for i in {1..30}; do
  kill -0 "$server"
  if [[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8766/)" == 403 ]]; then break; fi
  sleep 0.3
done
kill -0 "$server"
[[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8766/)" == 403 ]] || exit 1
ts serve --bg http://127.0.0.1:8766
echo "Phone address: https://$PARLEO_HOST/"
echo "Keep this window open and your Mac awake. Press Ctrl+C to stop."
wait "$server"
