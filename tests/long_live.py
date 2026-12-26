"""Opt-in local Ollama integration. No cloud speech or remote API."""
import httpx
import json
from pathlib import Path

with httpx.Client(base_url="http://127.0.0.1:8765",trust_env=False,timeout=400) as client:
    catalog=client.get("/textbook/one",headers={"X-Parleo":"textbook"}).json()
    chapter=", ".join(t for x in catalog["lessons"] if x["unit"]=="1" and int(x["number"])<=3 for t in x["terms"])
    data=dict(topic="À Paris, Léa rencontre Paul. Ils se saluent et passent une journée ensemble. Dialogues simples.",known="",practice="bonjour",chapter=chapter,coverage=0,new_limit=100,extended=True)
    for i in range(25):
        res=client.post("/listening",json=data,headers={"X-Parleo":"listening"})
        if not res.is_success:
            print(res.text[:120])
        res.raise_for_status()
        draft=res.json()
        print(i+1,draft["status"],draft["metrics"]["total"],draft["metrics"]["missing_targets"])
        if draft["status"]!="continue":
            break
        Path("private/long-checkpoint.json").write_text(json.dumps(draft,ensure_ascii=False))
        data["previous"]=[dict(fr=f,zh=z) for f,z in draft["lines"]]
    assert draft["status"]=="ready"
    assert 1000<=draft["metrics"]["total"]<=1200
    Path("private/long-test.json").write_text(json.dumps(draft,ensure_ascii=False))
