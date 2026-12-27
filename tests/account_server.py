"""Disposable authenticated study server."""
from pathlib import Path
import tempfile
import uvicorn
import learner_sync
import accounts
import google_voice
from study import app

if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        learner_sync.database = Path(folder) / "test.sqlite"
        google_voice.ledger = Path(folder) / "usage.sqlite3"
        accounts.provision("owner","disposable-test")
        uvicorn.run(app,host="127.0.0.1",port=18766)
