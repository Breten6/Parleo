"""Score manually marked blinded responses. Run from this directory or by path."""
from collections import Counter, defaultdict
import json
from math import ceil
from pathlib import Path
import re
from statistics import median
from blind import rows, unique
from cases import cases

here=Path(__file__).parent


def repeat(a,b):
    def grams(text):
        s=re.sub(r"[\W_]+","",text.casefold())
        return Counter(s[i:i+3] for i in range(len(s)-2))
    x,y=grams(a),grams(b)
    return bool(a and (a==b or 2*sum((x&y).values()) >= .85*max(1,sum(x.values())+sum(y.values()))))


def costs(batch):
    times=sorted(x["ms"]/1000 for x in batch)
    calls=[p for x in batch for p in x['usage']]
    return [round(t,3) for t in [sum(times),median(times),times[ceil(len(times)*.95)-1]]]+[
        len(calls),*[sum(column) for column in zip(*calls)]]


def marks(folder,records):
    versions=defaultdict(list)
    for k,a in unique(records):
        versions[k].append(a)
    flags={}
    for row in (folder/"marks.txt").read_text().splitlines():
        k,*scores=row.split()
        assert len(scores)==len(versions[k]),(k,versions[k])
        for a,s in zip(versions[k],scores):
            flags[k,a]=s
    return flags


if __name__=="__main__":
    records=list(rows(here/"results"))
    flags=marks(here,records)
    for split in ("dev","validation"):
        tasks={x['id']:x for x in cases(split)}
        print(split)
        for arm in "ABCD":
            score=Counter()
            denom=Counter()
            batch=[x for x in records if x['arm']==arm and x['id'] in tasks]
            assert len(batch)==len(tasks)
            for row in batch:
                k=row['id']
                s=flags[k,row['answer']]
                c=tasks[k]['category']
                history=tasks[k]['payload']['turns']
                targets='H'
                if c not in ('hint','confused','understood'): targets+='Q'
                if c in ('wrong','repeat') or k=='32': targets+='L'
                if c in ('right','switch') or k=='33': targets+='OY'
                if c in ('wrong','right','repeat','new') or k=='32': targets+='RSEJ'
                if c in ('repeat','confused'): targets+='P'
                if c in ('understood','hint'):
                    denom[c]+=1
                    score[c]+='P' in s
                if history:
                    targets+='CT'
                    if any(repeat(row['answer'],p['answer']) for p in history):s+='T'
                if set('QRSE')<=set(s):s+='J'
                denom.update(targets)
                score.update(set(targets)&set(s))
            print(arm,' '.join(f"{k}{score[k]}/{v}" for k,v in sorted(denom.items())),costs(batch),
                  sum(bool(r['retrieval']) for r in batch),'failures',*[r['id'] for r in batch if 'H' in flags[r['id'],r['answer']]])
