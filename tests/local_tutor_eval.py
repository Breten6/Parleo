"""Run only with an existing local Qwen instance. No learner accounts or cloud calls."""
from time import perf_counter
from unittest.mock import patch
import json
import re
from fastapi.testclient import TestClient
from study import core
import tutor


def run():
    cases = [
        ("contrast", dict(prompt="Explain bon vs bien briefly.", language="en", style="brief"),
         lambda s: all(k in s.lower() for k in ("bon", "bien", "adjective", "adverb"))),
        ("guided", dict(prompt="Help me choose between avoir and être when talking about age.", style="guided", language="en"),
         lambda s: s.count("?")==1 and not re.search(r"avoir|être|j['’]ai",s,re.I)),
        ("follow-up", dict(prompt="What about nous?", language="en", turns=[dict(question="aller in the present, je?", answer="Je vais.")]),
         lambda s: bool(re.search("nous allons",s,re.I)) and "pronoun" not in s.lower()),
        ("age", dict(prompt="请简短纠错 Je suis 28 ans.", language="zh-CN", style="brief"),
         lambda s: bool(re.search("j['’]ai 28 ans",s,re.I)) and "avoir" in s and "复数" not in s),
        ("gender", dict(prompt="What is the gender of maison?", language="en"),lambda s:"feminine" in s.lower()),
        ("article", dict(prompt="请解释 un livre 的意思。", language="zh-CN"),lambda s:"书" in s and "livre" in s.lower()),
        ("guide-negation",dict(prompt="Give me a hint for negation in French.",language="en",style="guided"),
         lambda s:s.count("?")==1 and bool(re.search("verb|negat",s,re.I)) and not re.search(r"\bne\b.*\bpas\b",s,re.I)),
    ]
    with TestClient(core,headers={"X-Parleo":"tutor"}) as http:
        for key, data, check in cases:
            start = perf_counter()
            with patch.object(tutor, "complete", wraps=tutor.complete) as calls:
                response = http.post("/tutor/reply",json=dict(kind="chat",**data))
            text = response.json().get("text","")
            print(json.dumps(dict(case=key, calls=calls.call_count, status=response.status_code,
                                  seconds=round(perf_counter()-start,2), passed=bool(check(text)),
                                  text=text),ensure_ascii=False),flush=True)


if __name__ == "__main__":
    run()
