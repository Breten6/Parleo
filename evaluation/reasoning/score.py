"""Reproduce the independent grades and verify that all variants saw identical tasks."""
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys

from run import tasks
from blind import unique
from report import costs

here = Path(__file__).resolve().parent
keys = {t["id"]: hashlib.sha256(json.dumps(t, sort_keys=True).encode()).hexdigest() for t in tasks(None)}
sources = ("A", "B", "new")
batches = {name: json.loads((here / "results" / (name + ".json")).read_text()) for name in sources}
rows = [r for seq in batches.values() for r in seq]
assert len({(r["model"], r["seed"]) for r in rows}) == 1
for name, batch in batches.items():
    assert len({r["commit"] for r in batch}) == 1
    assert [r["id"] for r in batch] == list(keys)
    assert all(r["fixture"] == keys[r["id"]] for r in batch)

ordered = unique(rows)
if "--review" in sys.argv:
    for i, (key, text) in enumerate(ordered, 1):
        print(i, key, " ".join(text.split()) or "<empty>")
    sys.exit()
grades = {}
for mark in (here / "marks.txt").read_text().splitlines():
    key, *scores = mark.split()
    answers = [a for q, a in ordered if q == key]
    assert answers and len(answers) == len(scores), (key, len(answers), scores)
    for answer, grade in zip(answers, scores):
        assert (key, answer) not in grades
        assert grade.rstrip("R") in ("P", "V", "F", "W", "X", "U"), grade
        assert not grade.endswith("R") or 29 <= int(key[1:]) <= 35
        grades[key, answer] = grade
assert len(grades) == len(ordered)

for name, batch in batches.items():
    totals = Counter()
    errors = []
    for r in batch:
        key = r["id"]
        mark = grades[key, r["answer"]]
        assert r["status"] == 200 or mark == "U"
        totals["answer"] += mark[0] in "PVF"
        totals["reason"] += key not in {"R36", "R37"} and mark[0] == "P"
        totals["false"] += mark[0] in "FX"
        totals["false_despite_correct"] += mark[0] == "F"
        totals["repeat"] += mark.endswith("R")
        totals["unanswered"] += mark[0] == "U"
        totals["http_failure"] += r["status"] != 200
        totals["local_without_generation"] += not r["usage"] and r["status"] == 200
        if mark != "P":
            errors.append(key + "-" + mark)
    print(name, batch[0]["commit"][:7], dict(totals))
    print("seconds total, median, p95, calls, input, output", costs(batch))
    print("exceptions", " ".join(errors))
