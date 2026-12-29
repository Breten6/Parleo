"""Run independent authored turns, without learner data, against the selected checkout."""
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

rows = list(csv.reader(Path(__file__).with_name("open.tsv").open(), delimiter="\t"))
assert len(rows) == len({row[1] for row in rows}) == 100
assert local_model.MODEL == "qwen3.5:9b"
with TestClient(core, headers={"X-Parleo":"tutor"}) as client, open(sys.argv[1],"x") as out:
    for i,(group,prompt,target,*prior) in enumerate(rows,1):
        turns = [dict(question=prior[0],answer=prior[1])] if prior else []
        language = "zh-CN" if re.search("[一-鿿]",prompt) else "fr" if re.match("Quel|Corrige|Est-il|Et |Mets|Maintenant|Pourquoi",prompt) else "en"
        with patch.object(tutor,"complete",wraps=tutor.complete) as model:
            start = time.perf_counter()
            try:
                response = client.post("/tutor/reply",json=dict(kind="chat",prompt=prompt,turns=turns,language=language,detailed=True))
                status,answer = response.status_code,response.json().get("text","")
            except Exception as error:
                status,answer = 0,type(error).__name__
            row = dict(id=i,group=group,status=status,answer=answer,calls=model.call_count,ms=round((time.perf_counter()-start)*1000,3))
            print(json.dumps(row,ensure_ascii=False),file=out,flush=True)
