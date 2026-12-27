#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
umask 077
dir="$PWD/private/mobile"
ts() { tailscale --socket="$dir/tailscaled.sock" "$@"; }
[[ -f "$dir/gateway.json" ]] || { echo "Missing gateway configuration.";exit 1; }
ts status >/dev/null || { echo "Start Mobile.command first.";exit 1; }
zsh desktop/serve-private.zsh 2>"$dir/private.log" &
private_pid=$!
zsh desktop/serve-online.zsh 2>"$dir/online.log" &
online_pid=$!
cleanup() {
 if [[ "${active:-}" == yes ]]; then
  ts funnel --https=8443 off || true
  ts serve --bg --https=443 http://127.0.0.1:8766 || true
 fi
 kill "$private_pid" "$online_pid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 0' INT TERM HUP
for port in 8767 8768; do
 for attempt in {1..40}; do
  kill -0 "$private_pid" "$online_pid"
  if [[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$port/)" == 403 ]];then break;fi
  sleep .3
 done
 [[ "$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$port/)" == 403 ]] || exit 1
done
kill -0 "$private_pid" "$online_pid"
ts serve --bg --https=443 http://127.0.0.1:8767
active=yes
ts funnel --bg --https=8443 http://127.0.0.1:8768
echo "Keep this window and Mobile.command running. Press Ctrl+C to stop."
wait "$online_pid"
