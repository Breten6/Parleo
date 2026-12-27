#!/bin/zsh
set -eu
cd "${0:A:h}"
source desktop/voice-env.zsh
url=http://127.0.0.1:8765/
launch_parleo_window() {
    if [[ ${PARLEO_DESKTOP:-0} == 1 && -d "/Applications/Google Chrome.app" ]]; then
        open -na "Google Chrome" --args "--app=$url"
    else
        open "$url"
    fi
}
if curl --silent --fail "${url}openapi.json" | grep -q 'Parléo Study'; then
    launch_parleo_window
    exit 0
fi
if [[ ! -x .venv/bin/python ]]; then
    echo 'Install the Python environment described in README.md first.'
    exit 1
fi
if [[ ! -x .venv/bin/slide-ocr || SlideOCR.swift -nt .venv/bin/slide-ocr ]]; then
    swiftc SlideOCR.swift -o .venv/bin/slide-ocr || echo 'OCR unavailable. Paste text instead.'
fi
(
    for attempt in {1..30}; do
        if curl --silent --fail "${url}openapi.json" | grep -q 'Parléo Study'; then
            launch_parleo_window
            break
        fi
        sleep 0.3
    done
) &
exec .venv/bin/python -m uvicorn study:app --host 127.0.0.1 --port 8765
