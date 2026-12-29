"""Real detailed chat requests. Targets never enter a model message."""
import csv
import json
from pathlib import Path
import re
import sys
import time
from unittest.mock import patch
from fastapi.testclient import TestClient
import local_model
from study import core
import tutor


def run(path):
    with Path(__file__).with_name("dialogues.tsv").open() as f:
        rows=list(csv.reader(f,delimiter="\t"))
    assert len({row[-2] for row in rows})==len(rows)==36
    assert local_model.MODEL=="qwen3.5:9b"
    with TestClient(core,headers={"X-Parleo":"tutor"}) as client, open(path,"x") as out:
        for i,(group,*chain,prompt,gold) in enumerate(rows,1):
            assert len(chain) in (2,4)
            lang="zh-CN" if re.search("[一-鿿]",prompt) else "fr" if prompt.startswith(("Et ","Quel ")) else "en"
            turns=[dict(question=q,answer=a) for q,a in zip(chain[::2],chain[1::2])]
            with patch.object(tutor,"complete",wraps=tutor.complete) as model:
                start=time.perf_counter()
                try:
                    r=client.post("/tutor/reply",json=dict(kind="chat",prompt=prompt,language=lang,detailed=True,turns=turns))
                    status,text=r.status_code,r.json().get("text","")
                except Exception as exc:
                    status,text=0,type(exc).__name__
                ms=round((time.perf_counter()-start)*1000,2)
                print(json.dumps(dict(id=i,group=group,status=status,answer=text,calls=model.call_count,ms=ms),
                                 ensure_ascii=False),file=out,flush=True)
                print(i,status,ms,flush=True)


if __name__=="__main__":
    run(sys.argv[1])
