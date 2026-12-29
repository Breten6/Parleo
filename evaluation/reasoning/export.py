"""Export only the three synthetic API studies. Never read any application database."""
import json
from pathlib import Path
import sys

from run import tasks

dest = Path(__file__).resolve().parent / "results"
dest.mkdir(exist_ok=True)
for name in ("A", "B", "new"):
    rows = list(map(json.loads, (Path(sys.argv[1]) / (name + ".jsonl")).read_text().splitlines()))
    assert [r["id"] for r in rows] == [t["id"] for t in tasks(None)]
    with (dest / (name + ".json")).open("x") as out:
        json.dump(rows, out, ensure_ascii=False, indent=2)
        out.write("\n")
