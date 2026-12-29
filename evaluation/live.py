"""Run a fixed set of independent requests against a checkout on PYTHONPATH."""
import csv
import json
from pathlib import Path
import sys
from time import perf_counter
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import core
import tutor
import local_model

def run(output, suite='live'):
    assert local_model.MODEL == "qwen3.5:9b"
    assert suite in {'live','confirm','transfer'}
    path = Path(__file__).with_name(suite+'.tsv')
    with path.open() as f:
        rows = list(csv.reader(f, delimiter='\t'))
    assert len(rows) == 50
    with TestClient(core, headers={'X-Parleo':'tutor'}) as http, open(output,'x') as log:
        for i, (group, prompt, rubric, *prior) in enumerate(rows, 1):
            turns = [dict(question=prior[0],answer=prior[1])] if prior else []
            with patch.object(tutor,'complete',wraps=tutor.complete) as model:
                start = perf_counter()
                try:
                    response = http.post('/tutor/reply',json=dict(kind='chat',prompt=prompt,turns=turns))
                    code = response.status_code
                    text = response.json().get('text','')
                except Exception as exc:
                    code, text = 0, type(exc).__name__
                ms = round((perf_counter()-start)*1000,2)
                record = dict(id=i, group=group, ms=ms, status=code, calls=model.call_count, answer=text)
                print(json.dumps(record,ensure_ascii=False),file=log,flush=True)
                print(i,code,model.call_count,ms,flush=True)

if __name__=='__main__':
    run(*sys.argv[1:])
