"""Exercise Chat with disposable accounts on loopback. Run from the project root."""
from contextlib import ExitStack
import os
from pathlib import Path
import socket
import subprocess
from tempfile import TemporaryDirectory
from threading import Thread
import time
from unittest.mock import patch

import httpx
import uvicorn

import accounts
import google_voice
import learner_sync
import study
import tutor


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "private" / "teacher-qa"


def offline(*args, **kwargs):
    raise httpx.ConnectError("Provider calls disabled during teacher QA")


def check(script, course):
    with TemporaryDirectory(dir=OUT) as tmp, ExitStack() as stack:
        work = Path(tmp)
        (work / "private/book").mkdir(parents=True)
        (work / "private/book/progress.json").write_text('{"unit":"1","number":"3","revision":"qa-01"}')
        for module, name, value in [
            (learner_sync, "database", work / "test.sqlite"),
            (google_voice, "ledger", work / "voice.sqlite"),
            (google_voice, "configured", lambda: False),
            (google_voice, "synthesize", offline),
            (study, "root", work), (study, "course_source", course), (tutor, "root", course),
            (httpx.Client, "send", offline), (socket, "create_connection", offline),
        ]:
            stack.enter_context(patch.object(module, name, value))
        accounts.provision("owner", "disposable-test")
        sock = stack.enter_context(socket.socket())
        sock.bind(("127.0.0.1", 0))
        endpoint = "127.0.0.1:" + str(sock.getsockname()[1])
        server = uvicorn.Server(uvicorn.Config(study.app, log_level="error", access_log=False))
        thread = Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(200):
                if server.started:
                    break
                time.sleep(0.05)
            if not server.started:
                raise RuntimeError("Could not start preview")
            test = work / script.name
            test.write_text(script.read_text().replace("127.0.0.1:18766", endpoint))
            return subprocess.run(["node", str(test)], cwd=work,
                                  env={**os.environ, "SHOTS": str(OUT)}, timeout=100).returncode
        finally:
            server.should_exit = True
            thread.join(timeout=10)
            if thread.is_alive():
                raise RuntimeError("Preview did not close")


if __name__ == "__main__":
    source = Path(os.getenv("PARLEO_EVAL_COURSE", ROOT / "private")).resolve()
    if not (source / "book/catalog.json").is_file():
        raise SystemExit("Set PARLEO_EVAL_COURSE to the authorized local course directory.")
    OUT.mkdir(mode=0o700, parents=True, exist_ok=True)
    failures = []
    for path in sorted((ROOT / "tests").glob("teacher-*.browser.cjs")):
        if check(path, source):
            failures.append(path.name)
            print("FAIL", path.name)
        else:
            print("PASS", path.name)
    if failures:
        raise SystemExit(", ".join(failures))
