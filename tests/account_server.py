"""Disposable authenticated study server."""
from pathlib import Path
import tempfile
import io
import wave
import uvicorn
import learner_sync
import accounts
import google_voice
from study import app

if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        learner_sync.database = Path(folder) / "test.sqlite"
        google_voice.ledger = Path(folder) / "usage.sqlite3"
        def simulated_speech(text, voice):
            stream = io.BytesIO()
            with wave.open(stream, "wb") as output:
                output.setparams((1,2,24000,0,"NONE",""))
                output.writeframes(bytes(2400))
            return google_voice.Response(stream.getvalue(),media_type="audio/wav")
        google_voice.synthesize = simulated_speech
        google_voice.configured = lambda: True
        accounts.provision("owner","disposable-test")
        uvicorn.run(app,host="127.0.0.1",port=18766)
