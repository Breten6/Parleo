"""Use the existing metered API runner against a separate application checkout."""
from pathlib import Path
import sys
import runpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "adaptation"))
import cases


def tasks(_):
    for i, row in enumerate((here / "items.txt").read_text().splitlines(), 1):
        level, language, *history, prompt, target = row.split("|")
        turns = [dict(question=history[0], answer=history[1])] if history else []
        yield dict(id=f"R{i:02}", target=target, payload=dict(
            kind="chat", level=level, prompt=prompt, language=language, detailed=True, turns=turns))


if __name__ == "__main__":
    cases.cases = tasks
    runpy.run_path(str(here.parent / "adaptation/run.py"), run_name="__main__")
