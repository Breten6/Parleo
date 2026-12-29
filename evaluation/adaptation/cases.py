"""Original, synthetic, fixed-history tasks. No examples from a learner or course."""
import json
from pathlib import Path


def cases(split):
    data = json.loads(Path(__file__).with_name(split+".json").read_text())
    for key, category, prompt, target, criterion, history, language, style in data["items"]:
        yield dict(id=key, category=category, target=target, criterion=criterion, payload=dict(
            kind="chat", detailed=True, level="A1", language=language, style=style, prompt=prompt,
            lessons=["1:3", "1:4"], turns=[dict(question=q,answer=a) for q,a in data["history"].get(history,[])]))
