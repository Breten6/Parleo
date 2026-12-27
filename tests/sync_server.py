"""Disposable local test server. Run with PYTHONPATH=."""
import tempfile
from pathlib import Path
import uvicorn
import learner_sync
from study import core as app

if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        learner_sync.database = Path(folder) / "test.sqlite"
        uvicorn.run(app,host="127.0.0.1",port=18765)
