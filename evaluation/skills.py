"""Score production functions from a selected checkout, without provider access."""
from pathlib import Path
import json, subprocess, sys, time, re
from collections import Counter
from types import SimpleNamespace

HERE=Path(__file__).resolve().parent

def cases():
    items=[]
    for line in (HERE/'skills.txt').read_text().splitlines():
        if line.startswith('['):
            group=line[1:-1]
            continue
        parts=line.split('|')
        items.append(dict(group=group,q=parts[-1],prior=parts[1] if len(parts)==3 else '',
                          gold=parts[0] if len(parts)>1 else '-'))
    assert Counter(x['group'] for x in items)==dict(reading=90,boundary=45,commands=45,context=45,
        location=45,memory=45,examples=45,nouns=45,verbs=45)
    prompts=[x['q'] for x in items]+[x.split('\t')[1] for x in (HERE/'live.tsv').read_text().splitlines()]
    assert len(set(x.casefold() for x in prompts))==len(prompts)==500
    return items

def run(checkout,output):
    sys.path.insert(0,str(checkout.resolve()))
    import french_tools as fr, teaching_checks as checks
    assert Path(fr.__file__).resolve().parent==checkout.resolve()
    rows=cases()
    inputs=[{k:v for k,v in x.items() if k!='gold'} for x in rows[:315]]
    results=json.loads(subprocess.check_output(['node',HERE/'probe.cjs',checkout],
                        input=json.dumps(inputs),text=True))
    for row,res in zip(rows,results):
        row.update(res,passed=row['gold']==res['actual'])
    for row in rows[315:]:
        start=time.perf_counter()
        try:
            if row['group']=='examples':
                try:
                    actual='yes' if checks.example(row['q'])==row['q'] else 'no'
                except checks.Rejected:
                    actual='no'
            else:
                item=SimpleNamespace(prompt=row['q'],turns=[],kind='chat',context='',language='en',style='normal')
                actual=fr.reference(item) or ''
        except Exception as error:
            actual='ERROR '+type(error).__name__
        row.update(actual=actual,ms=(time.perf_counter()-start)*1000,
                   passed=bool(re.search(r"(?<![a-zà-ÿ])"+re.escape(row['gold'])+r"(?![a-zà-ÿ])",actual.lower())))
    with open(output,'x') as fp:
        for x in rows:
            print(json.dumps(x,ensure_ascii=False),file=fp)
    print(Counter(x['group'] for x in rows if x['passed']))

if __name__=='__main__':
    run(Path(sys.argv[1]),sys.argv[2])
