"""Interactive loopback preview using a fresh account, local speech and a temporary database."""
import argparse
from getpass import getpass
import os
from pathlib import Path
from tempfile import TemporaryDirectory

import uvicorn
import accounts
import google_voice
import learner_sync
import study
import tutor


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--course-root", type=Path, help="Local private directory containing book, p0 and references")
    args = cli.parse_args()
    if args.course_root:
        source = args.course_root.resolve(strict=True)
        if not (source / "book/catalog.json").is_file():
            cli.error("Missing course catalog")
        tutor.root = study.course_source = source
    for name in ("PARLEO_GOOGLE_TOKEN", "PARLEO_GCLOUD", "PARLEO_GOOGLE_PROJECT", "PARLEO_HOST", "PARLEO_OWNER"):
        os.environ.pop(name, None)
    accounts.COOKIE = "parleo_tutor_preview"
    with TemporaryDirectory() as folder:
        learner_sync.database = Path(folder) / "preview.sqlite"
        google_voice.ledger = Path(folder) / "usage.sqlite"
        password = getpass("Choose a temporary password for preview (10 to 80 characters): ")
        if not 10 <= len(password) <= 80:
            cli.error("Use 10 to 80 characters")
        accounts.provision("preview", password)
        print("Temporary account: preview. Use a private window and select Thomas. Server data expires on exit.")
        uvicorn.run(study.app, host="127.0.0.1", port=18769)


if __name__ == "__main__":
    run()
