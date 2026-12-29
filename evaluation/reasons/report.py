"""Recompute paired metrics from frozen prompts, timed responses and manual assessments."""
from collections import Counter
import csv
import json
from math import ceil
from pathlib import Path
from statistics import median
import sys

ROOT=Path(__file__).resolve().parent


def timing(rows):
    values=sorted(row["ms"] for row in rows)
    if values:
        return len(values),round(median(values),3),values[ceil(len(values)*.95)-1]
    return 0,None,None


def score(name):
    with (ROOT/"holdout.tsv").open() as stream:
        cases=list(csv.reader(stream,delimiter="\t"))
    answers=list(map(json.loads,(ROOT/f"{name}.ndjson").read_text().splitlines()))
    with (ROOT/f"{name}.grades.tsv").open() as stream:
        grades=list(csv.reader(stream,delimiter="\t"))
    assert len(cases)==len(answers)==len(grades)==72
    counts=Counter()
    for i,(case,row,(key,flags,comment)) in enumerate(zip(cases,answers,grades),1):
        assert int(key)==row["id"]==i and case[0]==row["group"] and comment
        assert flags in ("A","AR","AH","H","M","R")
        if row["status"]!=200 or not row["answer"]:
            assert flags=="M"
            counts["errors"]+=1
        counts["A"]+="A" in flags
        counts["R"]+="R" in flags
        counts["H"]+="H" in flags
        counts["AH"]+=flags=="AH"
        counts["joint"]+=flags=="AR"
        counts["controls"]+=flags=="AR" and case[0]=="control"
        counts[case[0]]+=flags=="AR"
    print(name,dict(counts))
    print("All / with inference (n, median, p95 ms)",timing(answers),timing([r for r in answers if r["calls"]]))
    return counts,timing(answers)


if __name__=="__main__":
    baseline,old=score("before")
    if "--baseline" not in sys.argv:
        candidate,new=score("after")
        assert candidate["joint"]>baseline["joint"] and candidate["H"]<baseline["H"]
        assert candidate["A"]>=baseline["A"] and candidate["controls"]>=baseline["controls"]
        assert candidate["AH"]<=baseline["AH"] and not candidate["errors"]
        assert all(new[i]<=1.1*old[i] for i in (1,2))
        print("Paired numerical gate passed")
