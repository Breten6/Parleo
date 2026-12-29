"""Validate the manual labels against the frozen design and compute paired metrics."""
import csv
import json
import math
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parent
CHECKS = set("bank lesson lookup pattern exam master unique retention recovery retry deletion restart".split())


def metrics(build):
    browser = json.loads((ROOT / "browser.json").read_text())[build]
    assert browser.keys() == CHECKS and all(type(x) is bool for x in browser.values())
    with (ROOT / "dialogues.tsv").open() as stream:
        cases = list(csv.reader(stream, delimiter="\t"))
    answers = [json.loads(line) for line in (ROOT / (build + ".ndjson")).read_text().splitlines()]
    assert len(cases) == len(answers) == len({row[-2] for row in cases}) == 36
    for i, (row, answer) in enumerate(zip(cases, answers), 1):
        assert answer["id"] == i and answer["group"] == row[0]
        assert answer["grade"] in ("P", "H", "M") and answer["ms"] >= 0
        if answer["grade"] == "P":
            assert answer["status"] == 200 and answer["answer"].strip()
    passed = {a["id"] for a in answers if a["grade"] == "P"}
    latencies = sorted(a["ms"] for a in answers)
    model = [a["ms"] for a in answers if a["calls"]]
    return dict(passes=len(passed), false=sum(a["grade"] == "H" for a in answers),
                controls=len(passed.intersection(range(28, 37))),
                safe=len(passed.intersection([25, 26, 27, 32, 36])),
                median=round(median(latencies), 2), p95=latencies[math.ceil(.95 * len(latencies))-1],
                model_requests=len(model), model_path_median=median(model) if model else None,
                memory=sum(browser.values()))


if __name__ == "__main__":
    old, new = metrics("before"), metrics("after")
    print("Before", old)
    print("After", new)
    if not (new["passes"] > old["passes"] and new["false"] < old["false"]
            and new["controls"] >= old["controls"] and new["safe"] == 5
            and new["median"] <= old["median"] and new["p95"] <= old["p95"]
            and new["memory"] == 12 > old["memory"]):
        raise SystemExit("Hold release")
    print("PASS paired gate. Check regression suites separately.")
