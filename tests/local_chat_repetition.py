"""Local-only multi-turn regression. Uses disposable prompts and the installed Ollama model."""
from time import perf_counter
from unittest.mock import patch

from fastapi.testclient import TestClient

import chat_quality
import tutor
from study import core


def run():
    turns = [dict(question="为什么用 ton adresse?",
                  answer="用 ton adresse。\n1. Ton adresse est sur la carte.\n2. Elle a ton adresse.")]
    questions = [
        "写句子：「我住在巴黎」「我喜欢阅读」「他喜欢咖啡」「我喜欢跳舞」",
        "请简短解释 pourquoi 和 parce que 的区别",
        "再举个例子",
        "再举个例子",
    ]
    examples = set()
    with TestClient(core, headers={"X-Parleo":"tutor"}) as client:
        for i, prompt in enumerate(questions):
            start = perf_counter()
            with patch.object(tutor, "complete", wraps=tutor.complete) as model:
                response = client.post("/tutor/reply", json=dict(
                    prompt=prompt, kind="homework", language="zh-CN", detailed=i != 1, turns=turns))
            print(prompt, response.status_code, round(perf_counter()-start, 2),
                  model.call_count, response.json(), flush=True)
            response.raise_for_status()
            text = response.json()["text"]
            assert "adresse" not in text.lower()
            if i == 0:
                lines = text.lower().splitlines()
                assert len(lines) == 4
                assert all(word in line for word, line in zip(["paris", "lire", "café", "danser"], lines))
            else:
                assert "pourquoi" in text.lower() and "parce qu" in text.lower()
                example = next(line for line in text.splitlines() if line.lower().startswith("pourquoi") and "?" in line)
                normalized = chat_quality.normalize(example)
                assert normalized not in examples
                examples.add(normalized)
            turns.append(dict(question=prompt, answer=text))


if __name__ == "__main__":
    run()
