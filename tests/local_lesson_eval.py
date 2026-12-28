"""Opt-in local integration check. Requires the private edition and local Ollama."""
from time import monotonic

from fastapi.testclient import TestClient

import lesson_search
import study
import tutor

# Regression set, cross-lesson set, then additional factual and negative controls.
# Keywords identify expected passages; a keyword alone is never a pass.
CASES = [
    ("第二课里，怎么问这是谁？", 2, "Qui est-ce", 28),
    ("第3课怎么问对方的地址？", 3, "Quelle est ton adresse", 32),
    ("第七课里买东西怎么问价钱？", 7, "combien", 51),
    ("第十课里不坐车，我步行去，书里是怎么说的？", 10, "pied", 66),
    ("In lesson 8, find a sentence with Colette.", 8, "Colette", 56),
    ("第1课课文里怎么介绍自己的丈夫？", 1, "mon mari", 25),
    ("第2课原文里有 je voyage sur Mars 吗？", 2, None, None),
    ("第3课怎么说云计算？", 3, None, None),
    ("第5课椅子上有什么？找出原句。", 5, "Sur la chaise", 42),
    ("第六课里，衬衫的颜色是怎么说的？", 6, "chemise est verte", 46),
    ("第9课有没有说公寓在几楼？给原句。", 9, "troisième étage", 62),
    ("第十一课说酒店靠近海滩，原句是什么？", 11, "à côté de la plage", 70),
    ("第17课要提议今晚做可丽饼，书上是怎样说的？", 17, "crêpes, ce soir", 100),
    ("第22课中说自己会说英语和德语的例句", 22, "anglais et allemand", 122),
    ("第29课里她刚刚做完了工作，这句话怎么说？", 29, "finir son travail", 158),
    ("第九课的公寓有私人游泳池吗？引用原文。", 9, None, None),
    ("第十一课有没有火星旅行的例句？", 11, None, None),
    ("第八课里谁在画面右边？找原句。", 8, "Debussy est à droite", 56),
    ("第22课里怎么回答自己周末能上班？", 22, "peux travailler le week-end", 122),
    ("第二十六课里买了乡下的房子，原话是什么？", 26, "maison à la campagne", 142),
    ("第十九课里 Sophie 和 Étienne 去哪里了？", 19, "au restaurant", 110),
    ("第八课有没有说画家喜欢打高尔夫球？", 8, None, None),
]


def run():
    catalog = {int(x["number"]): x for x in tutor.catalog() if x["unit"] != "0"}
    failures = []
    with TestClient(study.core, headers={"X-Parleo": "tutor"}) as client:
        for prompt, number, keyword, pdf in CASES:
            start = monotonic()
            lesson = catalog[number]
            scope = f"{lesson['unit']}:{number}"
            response = client.post(
                "/tutor/evidence",
                json={"prompt": prompt, "required": True, "lessons": [scope]},
            )
            response.raise_for_status()
            result = response.json()
            refs = result["sources"]
            if keyword is None:
                ok = "没找到" in result["text"] and not any(r["text"] for r in refs)
            else:
                ok = (
                    bool(refs)
                    and result.get("bookLesson") == scope
                    and refs[0]["pdf"] == pdf
                )
                ok = ok and keyword in refs[0]["text"] and keyword in result["text"]
                for ref in refs:
                    source = tutor.root / "p0/student" / f"{ref['pdf']}.txt"
                    ok = ok and ref["text"] in lesson_search.normalize(
                        source.read_text()
                    )
                    ok = (
                        ok
                        and ref["printed"] == ref["pdf"] - 2
                        and ref["text"] in result["text"]
                    )
            if not ok:
                failures.append(prompt)
            print(
                "PASS" if ok else "FAIL",
                round(monotonic() - start, 2),
                prompt,
                flush=True,
            )
    if failures:
        raise AssertionError(failures)


if __name__ == "__main__":
    run()
