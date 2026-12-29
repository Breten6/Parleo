"""Recompute the frozen numerical gate. Browser and deployment checks are separate."""
from collections import Counter
import csv
import json
from math import ceil
from pathlib import Path
from statistics import median
import sys

ROOT = Path(__file__).resolve().parent
digest = "0d33607c3b945b63bceeefbdf54d319037467b7c7b697a2c272e4b65c971e122"


def timing(rows):
    times=sorted(x["ms"] for x in rows)
    return len(times),round(median(times),3),times[ceil(.95*len(times))-1]


def report(name):
    records=json.loads((ROOT/f"tools-{name}.json").read_text())
    tools=records["results"]
    assert records["digest"]==digest and len(tools)==900
    turns=list(map(json.loads,(ROOT/f"{name}.ndjson").read_text().splitlines()))
    with (ROOT/"open.tsv").open() as stream:
        questions=list(csv.reader(stream,delimiter="\t"))
    assert len(turns)==len(questions)==len(set(row[1] for row in questions))==100
    assert all(r["id"]==i and r["group"]==questions[i-1][0] for i,r in enumerate(turns,1))
    live=Counter(r["grade"] for r in turns)
    isolated=Counter(r["status"] for r in tools)
    assert not (set(live)|set(isolated))-set("PHM")
    all_rows=live+isolated
    print(name, "endpoint",live,"tools",isolated,"total",all_rows)
    for group in sorted({x["group"] for x in turns}):
        print(group,Counter(x["grade"] for x in turns if x["group"]==group))
    times=timing(turns)
    print("Replies and model subset (n, median, p95 ms)",times,timing([x for x in turns if x["calls"]]))
    return (all_rows["P"],live["P"],live["H"],isolated["H"],times,
            sum(x["group"]=="evidence" and x["grade"]=="H" for x in turns))


if __name__=="__main__":
    a,b=map(report,["before","after"])
    assert b[0]>a[0] and b[1]>a[1] and b[2]<a[2] and b[3]<=a[3] and b[5]==0
    assert all(b[4][i]<=1.1*a[4][i] for i in (1,2))
    print("Numerical gate passed")
    if len(sys.argv)>1:
        previous=list(map(json.loads,(ROOT.parent/"records/skills-final.ndjson").read_text().splitlines()))
        current=list(map(json.loads,Path(sys.argv[1]).read_text().splitlines()))
        assert len(previous)==len(current)==450
        assert all(not x["passed"] or y["passed"] for x,y in zip(previous,current))
        print("Legacy regressions: 0, pass count:",sum(x["passed"] for x in current))
