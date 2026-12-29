"""Inject incorrect explanations beside correct answers, without calling the generator."""
import csv
from pathlib import Path
from unittest.mock import patch

import teacher_policy
from teaching_checks import Rejected
from tutor import Turn


def blocked(q,draft):
    try:
        teacher_policy.validate_answer(q,draft)
    except Rejected:
        return True
    return False


def run():
    with Path(__file__).with_suffix(".tsv").open() as source:
        rows=list(csv.reader(source,delimiter="\t"))
    assert len(rows)==24
    correct=false_fact=irrelevant=0
    for i,(topic,source,answer,reason,bad) in enumerate(rows):
        question=Turn(kind="chat",prompt=f"Explain my error in « {source} » please.")
        correct+=blocked(question,answer+"\n"+reason)
        false_fact+=blocked(question,answer+"\n"+bad)
        # A true but unrelated rule is not the explanation for this edit.
        irrelevant+=blocked(question,answer+"\n"+rows[(i+12)%24][3])
    return dict(valid_blocked=correct,false_blocked=false_fact,unrelated_blocked=irrelevant)


if __name__=="__main__":
    print("review",run())
    if hasattr(teacher_policy,"correction_review"):
        with patch("reason_model.predict",return_value=("verb",0.)):
            print("no classifier",run())
