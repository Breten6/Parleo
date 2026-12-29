"""Frozen direct, two-order grammar probe. No system messages."""
import json
from pathlib import Path
import random
import sys
import time
import httpx
from local_model import ENDPOINT, MODEL, CONTEXT


def run(out):
    rng = random.Random(41)
    pairs = [(*s.split('|'),rng.randrange(2)) for s in Path(__file__).with_suffix('.txt').read_text().splitlines()]
    options = dict(num_ctx=CONTEXT,num_predict=160,seed=41,temperature=0)
    with httpx.Client(trust_env=False,timeout=90) as client:
        digest = next(m['digest'] for m in client.get(ENDPOINT.replace('chat','tags')).json()['models'] if m['name']==MODEL)
        def ask(q):
            return client.post(ENDPOINT,json=dict(model=MODEL,options=options,stream=False,think=False,
                messages=[dict(role="user",content=q)])).raise_for_status().json()
        ask("Say OK.")
        for rev in (0,1):
            for i,(topic,level,situation,good,bad,rule,flip) in enumerate(pairs,1):
                a,b=(bad,good) if flip ^ rev else (good,bad)
                q=("Which option fits in written French? Accept both if appropriate. Respond in English in one line: "
                   "A, B or BOTH | one brief precise reason or difference | full corrected French for a wrong option, "
                   f"or - if neither needs correction.\nContext: {situation}\nA: {a}\nB: {b}")
                start=time.perf_counter()
                try:
                    r=ask(q)
                    answer=r['message']['content']
                except Exception as exc:
                    answer,r=type(exc).__name__,{}
                row=dict(id=i,order=rev,a=a,b=b,answer=answer,model=digest,topic=topic,level=level,
                         key="BOTH" if rule.startswith("BOTH") else "A" if a==good else "B",
                         ms=round(1000*(time.perf_counter()-start),2),usage=[[r.get("prompt_eval_count"),r.get("eval_count")]])
                print(json.dumps(row,ensure_ascii=False),file=out,flush=True)


if __name__=="__main__":
    with open(sys.argv[1],'x') as out:
        run(out)
