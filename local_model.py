"""Local-only Ollama profile shared by tutoring, reading and listening."""
import os

MODEL = os.getenv("PARLEO_MODEL", "qwen3.5:9b")
if MODEL not in {"qwen3.5:9b", "qwen3:4b"}:
    raise RuntimeError("Unsupported local PARLEO_MODEL")
CONTEXT = 12288
ENDPOINT = "http://127.0.0.1:11434/api/chat"
