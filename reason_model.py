"""Small explanation topic classifier. It cannot certify or generate a correction."""
import math
import re
import json
from pathlib import Path
from functools import lru_cache

LABELS=("verb","number","article","elision","possessive","age")


def features(text):
    words=re.findall("[a-zà-ÿœ]+|[\u3400-\u9fff]+", text.casefold()[:800])
    result=set()
    for word in words:
        if re.match("[\u3400-\u9fff]",word):
            result.update(word[i:i+2] for i in range(len(word)-1))
        elif len(word)>2:
            result.add(word)
            if len(word)>5:
                result.add(word[:5]+"*")
    return result


def rank(weights,text):
    keys=features(text)
    scores=[sum(weights[k][i] for k in sorted(keys) if k in weights) for i in range(len(LABELS))]
    peak=max(scores)
    probs=[math.exp(v-peak) for v in scores]
    return [v/sum(probs) for v in probs]


@lru_cache(maxsize=1)
def bundled():
    path=Path(__file__).with_name("reason_weights.json")
    return json.loads(path.read_text()) if path.exists() else {}


def predict(text,weights=None):
    scores=rank(bundled() if weights is None else weights,text)
    return LABELS[scores.index(max(scores))],max(scores)
