"""Rebuild the scorecard from complete, reviewed response logs."""
from collections import Counter
import csv
import json
import math
from pathlib import Path
import statistics
import sys

from .skills import cases

ROOT = Path(__file__).resolve().parent
SUITES = ("live", "confirm", "transfer")
BUILDS = {"before": SUITES, "first": ("live",), "after": SUITES[:2], "final": SUITES}


def load(path):
    return [json.loads(line) for line in path.read_text().splitlines()]


def questions(suite):
    with (ROOT / (suite + ".tsv")).open() as stream:
        rows = list(csv.reader(stream, delimiter="\t"))
    if len(rows) != 50 or Counter(x[0] for x in rows) != dict.fromkeys(
        ("lexicon", "follow", "evidence", "correction", "explain"), 10
    ):
        raise ValueError("Expected five groups of ten in " + suite)
    return rows


def components(log):
    rows = cases()
    if len(log) != len(rows):
        raise ValueError("Missing component decisions")
    totals = Counter()
    for index, (sample, outcome) in enumerate(zip(rows, log), 1):
        if outcome["id"] != index or type(outcome["passed"]) is not bool:
            raise ValueError("Unmatched item")
        totals[sample["group"]] += int(outcome["passed"])
    return totals


def measure(suite, log):
    prompts = questions(suite)
    if len(log) != len(prompts):
        raise ValueError("Missing requests")
    for index, ((group, *_), row) in enumerate(zip(prompts,log), 1):
        if row["id"] != index or row["group"] != group:
            raise ValueError("Mismatched response")
        if row["grade"] not in ("P","H","M") or not math.isfinite(row["ms"]) or row["ms"] < 0:
            raise ValueError("Incomplete review or timer")
        if row["grade"]=="P" and (row["status"]!=200 or not row["answer"].strip()):
            raise ValueError("Failed request marked correct")
    times = sorted(row["ms"] for row in log)
    grades = Counter(row["grade"] for row in log)
    generated = [row["ms"] for row in log if row["calls"]]
    return dict(right=grades["P"], false=grades["H"], missed=grades["M"],
                safe=sum(x["grade"]=="P" and x["group"]=="evidence" for x in log),
                p50=statistics.median(times), p95=times[math.ceil(.95*len(times))-1],
                calls=sum(x["calls"] for x in log), generated=len(generated),
                model_ms=statistics.median(generated) if generated else None)


def failed(before, after):
    conditions = {"accuracy": after["right"]>before["right"],
                  "hallucinations": after["false"]<before["false"],
                  "median": after["p50"]<before["p50"],
                  "p95": after["p95"]<=before["p95"],
                  "evidence": after["safe"]==10}
    return [name for name, passed in conditions.items() if not passed]


def report(folder):
    bank = cases()
    identifiers = [row["q"] for row in bank]+[r[1] for suite in SUITES for r in questions(suite)]
    if len({s.casefold().strip() for s in identifiers}) != 600:
        raise ValueError("Duplicate questions")
    skills = {build:components(load(folder/f"skills-{build}.ndjson")) for build in ("before","after","final")}
    old, new = skills["before"], skills["final"]
    regressions = [k for k in old if new[k]<old[k]]
    blocked = regressions or sum(new.values())<=sum(old.values())
    lines = ["# French teacher evaluation", "",
             "## Components · 450 decisions", "",
             "| Category | Count | Production | Candidate 2 | Final |",
             "|---|---:|---:|---:|---:|"]
    for group, count in Counter(r["group"] for r in bank).items():
        lines.append(f"| {group} | {count} | {old[group]} | {skills['after'][group]} | {new[group]} |")
    lines.append("| **Total** | 450 | "+" | ".join(str(sum(c.values())) for c in skills.values())+" |")
    lines += ["", "## Tutor endpoint · 50 per row", "",
              "Each request may involve zero or several local Qwen calls. Times are milliseconds, including retries. The Qwen median covers only requests using the model. Model usage varies by build, so these subsets are not matched.", "",
              "| Suite | Build | Correct | Hallucinations | Other misses | Evidence | Median | P95 | Qwen requests / calls | Qwen median | Failed gates |",
              "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|"]
    for suite in SUITES:
        for build, selected in BUILDS.items():
            if suite not in selected:
                continue
            name=f"{suite}-{build}.ndjson"
            v=measure(suite,load(folder/name))
            if build=="before":
                baseline=v
            issues=failed(baseline,v) if build!="before" else []
            if build=="final" and issues:
                blocked=True
            model="—" if v["model_ms"] is None else f"{v['model_ms']:.2f}"
            lines.append(f"| {suite} | [{build}](records/{name}) | {v['right']} ({v['right']*2}%) | "
                         f"{v['false']} ({v['false']*2}%) | {v['missed']} | {v['safe']}/10 | "
                         f"{v['p50']:.2f} | {v['p95']:.2f} | {v['generated']} / {v['calls']} | {model} | "
                         f"{', '.join(issues) or '—'} |")
    lines += ["", "**Final measured gates: "+("HOLD" if blocked else "PASS")+"**. Application regressions are a separate mandatory check.",
              "", "The original 500 comprise 450 component decisions and 50 live requests. The two extra sets contain 50 requests each. Only transfer was held out until the final candidate. Do not pool component passes with factual accuracy or estimate production incidence from these small authored sets.",
              "", "See [protocol](PROTOCOL.md) for grading, run order, reproducibility and limitations."]
    return "\n".join(lines)+"\n",bool(blocked)


if __name__=="__main__":
    rendered,blocked=report(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/"records")
    print(rendered,end="")
    sys.exit(int(blocked))
