"""Run the same browser fixture against the project in the current working directory."""
import os
from pathlib import Path
import runpy

runner=runpy.run_path("tests/run_teacher.py")
runner["OUT"].mkdir(parents=True,exist_ok=True)
raise SystemExit(runner["check"](Path(__file__).with_name("plan.cjs"),Path(os.environ["PARLEO_EVAL_COURSE"])))
