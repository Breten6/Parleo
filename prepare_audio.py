"""Render the bundled French practice text locally on macOS."""
import json
from pathlib import Path
import subprocess
import tempfile
import wave

root = Path(__file__).resolve().parent / "web"
out = root / "audio"
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    for i, lesson in enumerate(json.loads((root / "lessons.json").read_text())):
        for j, row in enumerate(lesson["lines"] + lesson["quiz"]):
            target = out / f"{i}-{j}.wav"
            tmp = Path(folder) / "voice.aiff"
            subprocess.run(["say", "-v", "Thomas", "-o", tmp, row[0]], check=True)
            subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16", tmp, target], check=True)
            with wave.open(str(target)) as audio:
                if audio.getnframes() < 4000:
                    raise RuntimeError(f"Empty speech: {target}")
            print(target.name)
