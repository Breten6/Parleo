"""Match screenshot text to locally reviewed exercises, independent of file names."""
import hashlib
import json
import re
import unicodedata

from pydantic import BaseModel, Field


class Capture(BaseModel):
    text: str = Field(min_length=1, max_length=10000)
    lessons: list[str] | None = Field(default=None, max_length=45)


def terms(text):
    plain = unicodedata.normalize("NFKD", text.casefold())
    return re.findall(
        "[a-z]+", "".join(c for c in plain if not unicodedata.combining(c))
    )


def phrases(words):
    return set(zip(words, words[1:], words[2:]))


def identify(text, pages):
    words = terms(text)
    seen = phrases(words)
    candidates = []
    for page in pages:
        scores = {}
        for number, row in page["exercises"].items():
            expected = terms(row["question"])
            chunks = phrases(expected)
            shared = len(chunks & seen)
            # Short generic instructions and single page numbers are insufficient.
            if shared < 6 or shared < 0.42 * len(chunks):
                continue
            if len(set(expected) & set(words)) < 0.70 * len(set(expected)):
                continue
            scores[number] = shared
        if scores:
            candidates.append((sum(scores.values()), page, list(scores)))
    candidates.sort(key=lambda x: -x[0])
    if (
        not candidates
        or len(candidates) > 1
        and candidates[1][0] >= candidates[0][0] * 0.75
    ):
        return None
    _, page, numbers = candidates[0]
    return {**page, "exercises": {k: page["exercises"][k] for k in numbers}}


def signature(row):
    return hashlib.sha256((row["question"] + "\n" + row["answer"]).encode()).hexdigest()


def attach_notes(root, pdf, exercises):
    """Any source edit invalidates the matching private annotations."""
    try:
        pages = json.loads((root / "workbook-notes.json").read_text())
        for number, row in exercises.items():
            note = pages.get(str(pdf), {}).get(number)
            if isinstance(note, dict) and note.get("signature") == signature(row):
                row["study"] = note["study"]
    except (OSError, ValueError, AttributeError, KeyError):
        return


def locate(text, root, pages):
    """Find a likely *page*, not a verified answer, for an unreviewed crop."""
    seen = phrases(terms(text))
    if len(seen) < 16:
        return None
    hits = []
    for page in pages:
        pdf = page["pdf"]
        path = root / "p0/workbook" / f"{pdf}.txt"
        try:
            original = phrases(terms(path.read_text()))
        except (OSError, ValueError):
            continue
        shared = len(original & seen)
        if shared >= 14 and shared >= 0.46 * len(seen):
            hits.append((shared, page))
    hits.sort(key=lambda pair: -pair[0])
    if not hits or len(hits) > 1 and hits[1][0] >= 0.7 * hits[0][0]:
        return None
    return {**hits[0][1], "text": "", "unreviewed": True}
