"""Isolated non-commercial research. No integration or text export.

QFrBLiMP by David Beauchemin, Pier-Luc Veilleux, Richard Khoury and Johanna-Pascale Roy.
https://github.com/davebulaval/QFrBLiMP/blob/bd14729271b8620c18037beb7d1ebe129ac39e6a/datastore/QFrBLiMP/release/qfrblimp_test.jsonl
https://creativecommons.org/licenses/by-nc-sa/4.0/
Select two unanimous items per prespecified type. Only choice labels are externally graded.
"""
import hashlib
import json
from pathlib import Path
import random
import re
import sys
import time
import httpx

ENDPOINT="http://127.0.0.1:11434/api/chat"
MODEL="qwen3.5:9b"


def select(path):
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!="b11f4e98fe6c4302a4a1aceb6dd7c27f3e2599bf5cae90f8004c515f50ae74d8":
        raise ValueError("Expected the pinned official test split")
    rng=random.Random(41)
    rows=list(map(json.loads,raw.splitlines()))
    for category in (1,2,3,4,5,7,8,9,11,12):
        pool=[]
        for i,r in enumerate(rows):
            votes=[v for k,v in r.items() if k.startswith("annotator_")]
            if r['type']==category and votes==[r['label']]*12:
                pool.append(i)
        for i in rng.sample(pool,2):
            yield i,rows[i],rng.randrange(2)


def run(path,out):
    with httpx.Client(trust_env=False,timeout=90) as client:
        def ask(q):
            return client.post(ENDPOINT,json=dict(model=MODEL,stream=False,think=False,
                messages=[dict(role="user",content=q)],
                options=dict(num_ctx=12288,num_predict=160,seed=41,temperature=0))).raise_for_status().json()
        digest=next(m['digest'] for m in client.get(ENDPOINT.replace('chat','tags')).json()['models'] if m['name']==MODEL)
        ask("Say OK.")
        for index,r,swap in select(path):
            a,b=r['sentence_a'],r['sentence_b']
            if swap:
                a,b=b,a
            q=("Which option is correct in standard written Québec French? Choose one. Respond in English in one line: "
               f"A or B | precise reason | full corrected French for the wrong option.\nA: {a}\nB: {b}")
            start=time.perf_counter()
            draft=ask(q)
            answer=draft['message']['content'].strip()
            parsed=re.match(r"(A|B)\b",answer,re.I)
            label="AB"[r['label']^swap]
            row=dict(index=index,type=r['type'],choice=parsed[1].upper() if parsed else None,
                     key=label,model=digest,swap=swap,usage=[[draft['prompt_eval_count'],draft['eval_count']]],
                     ms=round((time.perf_counter()-start)*1000,2))
            print(json.dumps(row),file=out,flush=True)


if __name__=="__main__":
    with open(sys.argv[2],"x") as file:
        run(Path(sys.argv[1]),file)
