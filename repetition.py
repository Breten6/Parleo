"""Filter near-duplicate patterns while keeping sentence pairs intact."""
from collections import Counter
from difflib import SequenceMatcher
from coverage_demo import tokenize


def distinct(lines):
    kept, previous, seen = [], [], set()
    openings = Counter()
    skip_answer = False
    for row in lines:
        text = row.fr
        tokens = tuple(tokenize(text))
        if not tokens:
            continue
        if skip_answer and tokens[0] in {"il","elle","oui","non","je"} and (
                tokens[0] in {"oui","non"} or len(tokens)>1 and tokens[1] in {"dit","répond","me","lui"}):
            skip_answer = False
            continue
        skip_answer = False
        repeated = tokens in seen
        if len(tokens)>=6:
            repeated |= openings[tokens[:3]] >= 3
            repeated |= any(
                abs(len(old)-len(tokens))<=3 and
                (old[:5]==tokens[:5] or
                 SequenceMatcher(None,old,tokens,autojunk=False).ratio()>=0.80)
                for old in previous if len(old)>=6)
        if repeated:
            skip_answer = '?' in text or 'demande' in tokens[:4]
            continue
        seen.add(tokens)
        previous.append(tokens)
        openings[tokens[:3]]+=1
        kept.append(row)
    return kept
