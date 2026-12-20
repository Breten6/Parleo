"""Offline surface-form baseline. Does not infer grammar or lemmas."""
import json
from pathlib import Path
import re
import unicodedata


def normalize(value: str) -> str:
    return unicodedata.normalize("NFC", value.casefold()).replace("’", "'")


def tokenize(text: str) -> list[str]:
    return re.findall(r"[^\W\d_]+(?:['-][^\W\d_]+)*", normalize(text))


def measure(text: str, known_forms: list[str]) -> dict:
    known = {normalize(form) for form in known_forms}
    tokens = tokenize(text)
    if not tokens:
        raise ValueError("No words to evaluate")
    unknown = [token for token in tokens if token not in known]
    hits = len(tokens) - len(unknown)
    return dict(total=len(tokens), hits=hits, coverage=hits / len(tokens),
                unknown_forms=sorted(set(unknown)), passes_95=100*hits >= 95*len(tokens))


if __name__ == "__main__":
    path = Path(__file__).parent / "fixtures" / "lesson.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    print(json.dumps(measure(data["text"], data["known_forms"]), ensure_ascii=False, indent=2))
