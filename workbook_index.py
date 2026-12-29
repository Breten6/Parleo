"""Private, edition-bound workbook. OCR is used for retrieval only."""
import hashlib
import json
import re
from functools import lru_cache

from workbook_match import terms


def grams(text):
    # Six letters survive missing accents, spaces and line wraps.
    tokens = terms(text)
    s = "".join(tokens)
    # Column order varies across OCR engines. Whole words are also
    # evidence even if neighbouring columns were interleaved.
    return frozenset(s[i:i+6] for i in range(len(s)-5)).union(
        (t, weight) for t in tokens if len(t) >= 4 for weight in range(3)
    )


class Guide:
    def __init__(self, data):
        self.pages = data["pages"]
        self.files = data["files"]
        self.features = {}
        self.lines = {}
        for page, rows in data["matches"].items():
            info = self.pages[page]
            if info["printed"] != int(page) or info["pdf"] != int(page)+3 or rows.keys() != info["exercises"].keys():
                raise ValueError("Inconsistent workbook page")
            self.lines[page] = {k: "".join(terms(v)) for k,v in rows.items()}
            parts = {k: grams(v) for k, v in rows.items()}
            combined = frozenset().union(*parts.values())
            distinct = {k: v.difference(*(w for i, w in parts.items() if i != k))
                        for k, v in parts.items()}
            self.features[page] = combined, distinct

    def match(self, text):
        seen = grams(text)
        if len(seen) < 20:
            return None
        scores = sorted(((len(seen & features[0]), p)
                         for p, features in self.features.items()), reverse=True)
        if not scores:
            return None
        best, page = scores[0]
        if best < max(20, .40 * len(seen)):
            return None
        if len(scores) > 1 and scores[1][0] >= .75 * best:
            # Multiple pages may discuss the same topic. Accept only a
            # unique long verbatim prompt in this case, never a tie.
            prompt = "".join(terms(text))
            prompt = re.sub(r"^(?:ecrire|grammaire|vocabulaire|conjugaison|comprendre|phonetique)", "", prompt)
            if len(prompt) < 36:
                return None
            exact = [(p, k) for p, rows in self.lines.items() for k, line in rows.items()
                     if prompt in line]
            if len(exact) != 1 or exact[0][0] != page:
                return None
            k = exact[0][1]
            result = self.pages[page]
            return {**result, "exercises": {k: result["exercises"][k]}}
        # Do not add siblings on the strength of repeated instructions.
        _, parts = self.features[page]
        result = self.pages[page]
        selected = {k: result["exercises"][k] for k, v in parts.items()
                    if len(seen & v) >= max(10, .23 * len(v))}
        if selected:
            return {**result, "exercises": selected}
        return None


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def stamp(path):
    stat = path.stat()
    return stat.st_ino, stat.st_mtime_ns, stat.st_size


@lru_cache(maxsize=2)
def _load(index, sources, versions):
    data = json.loads(index.read_text())
    if any(digest(p) != data["refs"][p.name] for p in sources):
        return None
    return Guide(data)


def load(root):
    index = root / "workbook-guide/index.json"
    sources = tuple(root / "references" / name for name in ("workbook.pdf", "answers.pdf"))
    try:
        return _load(index, sources, tuple(stamp(p) for p in (index, *sources)))
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None


def clip(root, name):
    if not re.fullmatch(r"[1-9]\d?-[1-9]\d?-(?:q|a[01])\.jpg", name):
        return None
    guide = load(root)
    path = root / "workbook-guide" / name
    try:
        if guide and name in guide.files and not path.is_symlink() and digest(path) == guide.files[name]:
            return path
    except OSError:
        pass
    return None
