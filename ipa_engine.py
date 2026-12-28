"""Offline IPA only. Isolate native state and cap concurrent child processes."""
from pathlib import Path
from threading import BoundedSemaphore
import re
import subprocess
import sys

limit=BoundedSemaphore(5)

# TLFi, pronunciation and spelling: https://www.cnrtl.fr/definition/laid
# eSpeak NG uses the feminine reading for the isolated masculine adjective.
# Never substitute inside phrases, where context and liaison matter.
ISOLATED={"laid":"lɛ","laids":"lɛ","laide":"lɛd","laides":"lɛd"}


def transcribe(text):
    if value:=ISOLATED.get(text.strip().lower()):
        return value
    if not limit.acquire(blocking=False):
        raise ValueError("IPA busy")
    try:
        result=subprocess.run([sys.executable,Path(__file__).with_name("french_ipa.py")],
                              input=text,text=True,capture_output=True,timeout=6,check=True)
        ipa=result.stdout.strip()
        if not ipa:raise ValueError("No IPA")
        # TLFi https://www.cnrtl.fr/definition/depuis — correct only aligned tokens.
        # Preserve liaison, punctuation breaks and all other native readings.
        words = re.findall(r"[a-zà-öø-ÿœ]+", text.lower())
        if "depuis" in words:
            parts = ipa.split()
            positions = [i for i, part in enumerate(parts) if part != "|"]
            if len(words) == len(positions):
                for word, index in zip(words, positions):
                    if word == "depuis" and parts[index] == "dəpyi":
                        parts[index] = "dəpɥi"
                ipa = " ".join(parts)
        return ipa
    finally:
        limit.release()
