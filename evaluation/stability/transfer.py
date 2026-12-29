from pathlib import Path
import sys
import runpy

here=Path(__file__).parent
sys.path.insert(0,str(here/'../adaptation'))
import cases


def tasks(_):
    for i,row in enumerate((here/'transfer.txt').read_text().splitlines(),1):
        level,question,answer,prompt,target=row.split('|')
        yield dict(id=f"T{i}",target=target,payload=dict(kind="chat",level=level,prompt=prompt,
            language="zh-CN" if i==4 else "fr" if i==5 else "en",detailed=True,
            turns=[dict(question=question,answer=answer)]))


if __name__=="__main__":
    cases.cases=tasks
    runpy.run_path(str(here/'../adaptation/run.py'),run_name='__main__')
