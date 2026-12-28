"""Build a private, edition-bound sentence index from two local OCR passes."""
import hashlib
import json
from pathlib import Path
from lesson_search import common_sentences
import tutor


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def build(root, lessons):
    pdf = root / "references/student.pdf"
    before = digest(pdf)
    pages = {}
    for item in lessons:
        for page in tutor.student_pages(item):
            n = page["pdf"]
            files = [
                root / folder / f"{n}.txt" for folder in ("p0/student", "collation")
            ]
            if not all(x.exists() for x in files):
                raise ValueError(f"Missing source for PDF page {n}")
            a, b = (p.read_text() for p in files)
            rows = common_sentences(a, b)
            pages[str(n)] = dict(rows=rows, source=digest(files[0]))
    if digest(pdf) != before:
        raise ValueError("PDF changed during indexing")
    target = root / "lesson-index.json"
    tmp = target.with_suffix(".tmp")
    tmp.write_text(json.dumps(dict(pdf=before, pages=pages), ensure_ascii=False))
    tmp.replace(target)
    print(
        len(pages),
        "pages,",
        sum(len(p["rows"]) for p in pages.values()),
        "matching sentences",
    )


if __name__ == "__main__":
    build(tutor.root, tutor.catalog())
