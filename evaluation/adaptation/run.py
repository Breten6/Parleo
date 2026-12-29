"""Run with PYTHONPATH pointing to the application checkout under test."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
import local_model
from study import core
import tutor
from cases import cases

parser = argparse.ArgumentParser()
parser.add_argument('arm', choices=list('ABCD'))
parser.add_argument('split', choices=['dev','validation'])
parser.add_argument('destination', type=Path)
parser.add_argument('--seed', type=int, default=41)
parser.add_argument("--without-frame",action="store_true")
args = parser.parse_args()
if args.without_frame:
    try:
        import teaching_frame
    except ModuleNotFoundError:
        parser.error("--without-frame requires the continuity study checkout fe9d661")
    teaching_frame.ENABLED=False
repo = Path(tutor.__file__).parent
commit = subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
if args.arm == 'A':
    assert commit.startswith('79d84f2')
else:
    import adaptive_tutor
    adaptive_tutor.BEHAVIOR = args.arm in 'BD'
    adaptive_tutor.RETRIEVAL = args.arm in 'CD'
assert local_model.MODEL == "qwen3.5:9b"
tutor.root = Path(os.environ["PARLEO_EVAL_COURSE"])
send = httpx.Client.send
usage = []
model = local_model.MODEL
with httpx.Client(trust_env=False, timeout=100) as ollama:
    tag = next(x for x in ollama.get("http://127.0.0.1:11434/api/tags").json()["models"] if x["name"] == model)
    ollama.post(local_model.ENDPOINT,json=dict(model=model,stream=False,think=False,options=dict(
        num_ctx=12288,num_predict=3),messages=[dict(role="user",content="Bonjour")])).raise_for_status()


def meter(client, request, **kwargs):
    if request.url.host == 'testserver':
        return send(client,request,**kwargs)
    assert str(request.url) == local_model.ENDPOINT
    body = json.loads(request.content)
    assert body['model'] == model
    body['options']['seed'] = args.seed
    result = send(client, httpx.Request("POST", local_model.ENDPOINT, json=body,extensions=request.extensions), **kwargs)
    data = result.json()
    usage.append([data.get("prompt_eval_count"),data.get("eval_count")])
    return result


with TestClient(core,headers={"X-Parleo":"tutor"}) as client, patch.object(httpx.Client,'send',meter):
    with args.destination.open("x") as out:
        for case in cases(args.split):
            usage.clear()
            start = time.perf_counter()
            try:
                r = client.post('/tutor/reply',json=case['payload'])
                status, response = r.status_code, r.json()
                answer = response.get("text","")
            except Exception as exc:
                response, status, answer = {}, 0, type(exc).__name__
            row = dict(id=case["id"], arm=args.arm, without_frame=args.without_frame, status=status, answer=answer, usage=usage,
                       ms=round((time.perf_counter()-start)*1000,3), seed=args.seed, commit=commit,
                       model=tag['digest'], retrieval=response.get("demonstrations",[]),
                       fixture=hashlib.sha256(json.dumps(case,sort_keys=True).encode()).hexdigest())
            if "profile" in case:
                row.update(profile=case["profile"], turns=len(case["payload"]["turns"]))
            print(json.dumps(row,ensure_ascii=False),file=out,flush=True)
            print(row["id"],status,row["ms"],flush=True)
