"""Supply deterministic questions and actual previous teacher replies to the frozen transport."""
from pathlib import Path
import json
import subprocess
import sys

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'adaptation'))
import cases


def profiles(_):
    for row in (here/'profiles.txt').read_text().splitlines():
        kind,prompt,target=row.split('|')
        if kind in ('A1','A2','B1'):
            level,verb,scope=kind,prompt,target
            messages=[]
            continue
        n=len(messages)+1
        packet=json.loads(subprocess.check_output(['node',str(here/'profile.cjs')],text=True,
            input=json.dumps(dict(messages=messages,prompt=prompt,n=n,verb=verb))))
        payload=dict(kind='chat',detailed=True,level=level,language="fr" if level=='A2' else 'en',
                     prompt=prompt,lessons=[scope],turns=packet.pop('turns'))
        if packet.get('evidence'):
            payload['evidence']=packet['evidence']
        yield dict(id=f"{level}-{n:02}",category=kind,target=target,payload=payload,profile=packet)
        with open(sys.argv[3]) as f:
            result=json.loads(f.readlines()[-1])
        messages.append(dict(id=str(n),parent=str(n-1) if n>1 else None,prompt=prompt,answer=dict(text=result['answer'])))


if __name__=="__main__":
    import runpy
    cases.cases=profiles
    runpy.run_path(str(here.parent/'adaptation'/'run.py'),run_name='__main__')
