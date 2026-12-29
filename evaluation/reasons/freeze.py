"""Export feature weights only. Never ship generated sentences or learner data."""
import argparse
import json
import math
from pathlib import Path
from evaluation.reasons.train import evaluate
from reason_model import LABELS

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("checkpoint",type=Path)
    cli.add_argument("destination",type=Path)
    args=cli.parse_args()
    state=json.loads(args.checkpoint.read_text())
    table={k:[round(x,5) for x in row] for k,row in state["weights"].items()
           if max(abs(x) for x in row)>=.025 and len(k)<=28}
    assert all(len(row)==len(LABELS) and all(math.isfinite(x) and abs(x)<50 for x in row)
               for row in table.values())
    assert evaluate(table)==(18,18)
    with args.destination.open("x") as out:
        json.dump(table,out,ensure_ascii=False,sort_keys=True,indent=None,separators=(",\n",":"))
        out.write("\n")
    print(state["step"],state["counts"],len(table),evaluate(table))
