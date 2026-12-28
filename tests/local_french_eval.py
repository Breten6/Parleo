"""Synthetic closed-answer A1 probes. Run manually on local Ollama only."""
import json
import re
import sys
import time
import statistics
import httpx

CASES = [
    ("法语 un habit 的中文意思，选 衣服 或 习惯。", "衣服"),
    ("法语 une habitude 的中文意思，选 衣服 或 习惯。", "习惯"),
    ("Correct the French: Je habite à Lyon.", "j'habite à lyon"),
    ("Correct the French: Je suis 19 ans.", "j'ai 19 ans"),
    ("Complete with one word: Je connais ___ adresse. (your, informal)", "ton"),
    ("Complete with one word: Tu parles très ___ français. (bon/bien)", "bien"),
    ("Complete with one word: C'est une ___ idée. (bon/bien)", "bonne"),
    ("Which definite article goes before héros (singular), le or l'?", "le"),
    ("Present tense of aller for nous, verb only.", "allons"),
    ("Present tense of manger for nous, verb only.", "mangeons"),
    ("Present tense of finir for ils, verb only.", "finissent"),
    ("Present tense of prendre for vous, verb only.", "prenez"),
    ("Plural of cheval, no article.", "chevaux"),
    ("Complete: Hier, elles sont ___ au marché. (aller)", "allées"),
    ("Put in the negative using ne ... pas: J'ai un chat.", "je n'ai pas de chat"),
    ("Replace the object with a pronoun: Je vois Marie.", "je la vois"),
    ("Infinitive of the verb in Nous buvons du café.", "boire"),
    ("Conjugate acheter for je in the present, include the pronoun.", "j'achète"),
    ("Feminine singular of heureux.", "heureuse"),
    ("那 vous 呢？只给变位后的动词。", "habitez"),
]


def normalize(text):
    return re.sub(r'[.。!！]+$', '', text.lower().strip().replace('’', "'"))


def run(model):
    times, scores = [], []
    with httpx.Client(trust_env=False, timeout=100) as client:
        for i, (question, expected) in enumerate(CASES):
            messages = [dict(role="system", content="Answer French exercises. Return only the requested word or sentence without explanation.")]
            if i == len(CASES)-1:
                messages += [dict(role="user", content="habiter 直陈式现在时 nous 怎么变位？只给动词。"),
                             dict(role="assistant", content="habitons")]
            messages.append(dict(role="user", content=question+"\n/no_think"))
            start = time.perf_counter()
            data = client.post("http://127.0.0.1:11434/api/chat", json=dict(
                model=model, stream=False, think=False, messages=messages,
                format=dict(type="object", properties={"answer":{"type":"string"}},
                            required=["answer"], additionalProperties=False),
                options=dict(num_ctx=12288, num_predict=64, temperature=0, seed=42)
            )).raise_for_status().json()
            times.append(round(time.perf_counter()-start, 3))
            try:
                answer = json.loads(data["message"]["content"])["answer"]
            except (ValueError, KeyError, TypeError):
                answer = ""
            scores.append(normalize(answer) == expected and data.get("done_reason") == "stop")
            print(json.dumps(dict(case=i+1, seconds=times[-1], ok=scores[-1], answer=answer),
                             ensure_ascii=False), flush=True)
    print(model, sum(scores), len(scores), "first", times[0], "warm median",
          statistics.median(times[1:]), "warm max", max(times[1:]))


if __name__ == "__main__":
    run(sys.argv[1])
