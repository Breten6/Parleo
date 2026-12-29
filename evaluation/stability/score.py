"""Compute the frozen study metrics from synthetic logs and masked human-readable marks."""
from pathlib import Path
import sys
import re
import json
import collections

here=Path(__file__).parent
sys.path.insert(0,str(here.parent/'adaptation'))
from report import repeat, costs, marks
from blind import rows


def pairs():
    flags={int(k):[a,b] for k,a,b in (s.split() for s in (here/'pair_marks.txt').read_text().splitlines())}
    records=json.loads((here/'pairs.json').read_text())
    groups=collections.defaultdict(collections.Counter)
    for n,r in enumerate(records):
        assert (r['id'],r['order'])==(1+n%24,n//24)
        tag=re.match(r"(BOTH|A|B)\b",r['answer'].strip(),re.I)[1].upper()
        q=tag==r['key']
        mark=flags[r['id']][r['order']]
        for group in ('all',r['topic'],r['level'],r['order'],'both' if r['key']=='BOTH' else 'one'):
            groups[group].update(count=1,choice=q,reason='R' in mark,repair='M' in mark,
                                 joint=q and 'R' in mark and 'M' in mark,
                                 false_both=tag=='BOTH' and not q)
        r['selected']='both' if tag=='BOTH' else r[tag.lower()]
    print('group count choice reason repair joint false-both')
    for group,g in groups.items():
        print(group,*g.values())
    print('order flips',[a["id"] for a,b in zip(records,records[24:]) if a['selected']!=b['selected']],costs(records))


if __name__=='__main__':
    pairs()


def dialogues(folder,table=None):
    records=list(rows(folder))
    flags=marks(here,records)
    questions={}
    for row in (here/'profiles.txt').read_text().splitlines():
        kind,q,target=row.split('|')
        if kind in ('A1','A2','B1'):
            level=kind
            n=0
        else:
            n+=1
            questions[f'{level}-{n:02}']=(kind,target)
    for name in sorted(folder.glob("*.json")):
        stream=json.loads(name.read_text())
        assert len(stream)==60 and set(questions)=={r['id'] for r in stream}
        history=collections.defaultdict(list)
        groups=collections.defaultdict(list)
        for r in stream:
            k=r['id']
            kind,target=questions[k]
            level,step=k.split('-')
            score=flags[k,r['answer']]
            values={key:int(key in score) for key in 'QGLX'}
            explain=(kind in ('why','confusion','switch') or (kind=='correction' and target!='accept')
                     or k in ('A2-17','A2-19','B1-10','B1-14'))
            prev=history[level]
            values.update(E=int('E' in score) if explain else None,
                          S=int('S' in score) if kind=='confusion' else None,
                          replay=values['Q'] if kind=='replay' else None,
                          P=int(r['profile']['ok']),
                          T=int(any(repeat(r['answer'],a) for a in prev[-3:])) if kind not in ('replay','review') else None)
            prev.append(r['answer'])
            for category in ('total',level,(int(step)-1)//5):
                groups[category].append((r,values))
        if table:
            table(name.stem,groups)
            continue
        print(name.stem,stream[0]['commit'][:8])
        for category,data in groups.items():
            result=[]
            for key in data[0][1]:
                nums=[v[key] for _,v in data if v[key]!=None]
                result.append(f'{key}{sum(nums)}/{len(nums)}')
            print(category,*result,costs([r for r,_ in data]))
        print("unmet",*[r['id'] for r,v in groups['total'] if not v['Q']])
        print("requests with related signal",sum(bool(r["profile"].get("evidence")) for r in stream))


if __name__=='__main__' and (here/'sessions').exists():
    dialogues(here/'sessions')


def extras():
    transfer=here/'transfer'
    flags=marks(transfer,list(rows(transfer)))
    for path in sorted(transfer.glob("*.json")):
        batch=json.loads(path.read_text())
        assert len(batch)==8
        print(path.stem,sum('Q' in flags[r['id'],r['answer']] for r in batch),costs(batch))
    refs=json.loads((here/'human-reference.json').read_text())
    print("QFrBLiMP subset",sum(r['choice']==r['key'] for r in refs),len(refs),costs(refs))


if __name__=="__main__":
    extras()
