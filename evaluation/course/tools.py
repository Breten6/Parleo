"""Source-grounded tool checks. Only metadata and scores leave the local fixture."""
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import random
import subprocess
import sys
from time import perf_counter
import unicodedata

import french_tools
import lesson_search
import tutor
import workbook_index

HERE = Path(__file__).resolve().parent
root = tutor.root = Path(os.environ["PARLEO_EVAL_COURSE"])
rng = random.Random(509)
cases = []
results = []


def emit(group, q, expected, **kw):
    cases.append(dict(group=group, q=q, expected=expected, **kw))


def check(group, q, expected, run):
    before = perf_counter()
    actual = run()
    results.append(dict(group=group, status="P" if actual == expected else "M" if not actual else "H",
                        ms=(perf_counter()-before)*1000))
    emit(group, q, expected)


guide = workbook_index.load(root)
assert guide
matches = json.loads((root / "workbook-guide/index.json").read_text())["matches"]
prompts = [(p, i, s) for p, rows in matches.items() for i,s in rows.items() if len(s)>65]
rng.shuffle(prompts)
for p,i,s in prompts[:150]:
    # Screenshot transcription layer. Hide the page and strip the ending.
    text = s[:min(190, int(len(s)*.86))]
    def locate():
        found = guide.match(text)
        return [str(found["printed"]), sorted(found["exercises"])] if found else None
    check("ocr", text, [p,[i]], locate)

pages = [(x["unit"], x["number"], p) for x in tutor.catalog() for p in tutor.student_pages(x)]
rows = list(lesson_search.read_pages(root,pages))
keys = Counter(lesson_search.key(r["text"]) for r in rows)
corpus = [r for r in rows if len(r["text"])>=24 and keys[lesson_search.key(r["text"])]==1 and '»' not in r["text"]]
for index,r in enumerate(rng.sample(corpus,140)):
    phrase = r["text"]
    q = ("原文有没有«{}»？","Find «{}» in the book","Retrouve «{}»")[index%3].format(phrase)
    req = lesson_search.Search(prompt=q,lessons=[r["unit"]+":"+r["number"]],strict=True,required=True)
    candidates = [a for a in rows if (r["unit"],r["number"])==(a["unit"],a["number"])]
    def lookup():
        answer = lesson_search.search(req,candidates,lambda *_:None)
        return [(s["pdf"],s["text"]) for s in answer.get("sources",[])]
    check("excerpt",q,[(r["pdf"],phrase)],lookup)

male = "avion bureau chapeau jardin marché pantalon village toit lit pont pantalon balcon paysage voisin chemin journal gâteau bruit soleil crayon bateau manteau ordinateur train chocolat sourire pied doigt oiseau fromage musée métier spectacle portefeuille dictionnaire passage château fauteuil printemps sandwich arbre café gâteau savon parapluie repas couteau salon nuage".split()
female = "fleur chaise chemise voiture gare pomme chaussure rue montagne chanson erreur couleur fenêtre cuisine valise montre famille piscine ville boîte clé nature orange étoile porte route rivière chambre feuille semaine maison nuit plage question jupe soupe pluie journée neige réponse forêt table lettre main danse".split()
for gender,terms in (("m",list(dict.fromkeys(male))[:45]),("f",female)):
    for term in terms:
        check("noun","Genre grammatical de "+term,gender,lambda:(french_tools.noun(term) or (None,))[0])

for n,(p,i,s) in enumerate(prompts[150:250]):
    page=guide.pages[p]
    q = [f"练习册第{p}页第{i}题答案",f"Workbook page {p} exercise {i} without answers",
         f"练习册 P{p} 第{i}题，只看题",f"Workbook p. {p} question {i} with answers"][n%4]
    emit("key",q,[page["exercises"][i]["answer"],n%4 in (0,3)],page=page)

lessons=tutor.catalog()
for i,lesson in enumerate(lessons):
    u,l=lesson['unit'],lesson['number']
    emit("path",f"U{u} L{l} · {lesson['title']}",[u,l,lessons[i+1]["title"] if i<39 else None],
         pos=dict(unit=u,number=l))
for i in range(60):
    u = 1+i%9
    first = 4*u-3
    count=3+i%18
    size=1+(i//9)%4
    shape=i%5
    scope=f"U{u} L{first}-L{first+size-1}" if size>1 else f"U{u} L{first}"
    q=[f"{scope} 出{count}道题",f"Quiz me on {scope} with {count} questions",
       f"给我出{count}道{scope}的测试题",f"Test me on {scope}, {count} questions",
       f"用{scope}给我出{count}道题"][shape]
    emit("exam",q,[count,[str(j) for j in range(first,first+size)]])
for i in range(30):
    minutes=i+2
    q=[f"今天只有{minutes}分钟，安排一下学习",f"Plan a {minutes} minute lesson",f"帮我安排{minutes}分钟的复习"][i%3]
    emit("budget",q,minutes)
    q=[f"不要出{minutes}道考试题",f"Explain how to prepare a {minutes} minute lesson",f"“给我出{minutes}道题”怎么说"][i%3]
    emit("boundary",q,None)
for i,(p,num,s) in enumerate(prompts[:60]):
    q=[f"练习册P{p}第{num}题",f"Workbook page {p} exercise {num}",f"练习册第{p}页第{num}题"][i%3]
    emit("locator",q,[int(p),num])

phrases = """la gare|le quai|une brosse|le départ|une affiche|la boîte aux lettres|des lunettes|la pluie|le gymnase|une valise|un musée|le métro|une écharpe|le balcon|la chaise|une robe|la salade|le marché|un gâteau|une horloge|le jardin|le château|la route|la nuit|une chemise|un petit café|la Bretagne|la cuisine|du thé|l’eau minérale|une chambre libre|le soleil|la mer|un hôtel|la boulangerie|ma carte|du pain|le mariage|cette maison|le centre-ville|la forêt|ta sœur|l’automne|la montagne|le bruit|mon passeport|tes clés|le matin|les vacances|un repas|un billet simple|la piscine|un croissant|ma voiture|la porte|la fenêtre|la lecture|une lettre|un avion|deux pommes|le premier étage|une question|mon portable|une idée|à bientôt|le vélo|l’addition|un bureau|une cave|le chemin|une amie|la neige|ma journée|une douche|la télévision|la plage|une serviette|du fromage|le Canada|en Belgique|la langue|un médecin|une chaise rouge|le travail|un sourire|quel dommage|le déjeuner|le week-end|un ticket|un couteau|une association|la rentrée|un feu rouge|un oiseau|un château fort|le prénom|une chanson|la rivière|une fleur|la couleur""".split('|')
for i,term in enumerate(phrases):
    q=["{} 的音标","pronounce {}","que signifie {} ?","{} meaning in French","朗读 «{}»"][i%5].format(term)
    emit("reading",q,term)
    # Distinct event traces. Duration since last independent success is varied independently.
    streak=i%5+1
    age=(i//5)*2
    mode=(i//7)%4
    due=[1,3,7,14,30][streak-1]
    emit("retention",f"Recall {term} after {age} days / {streak} / {mode}",
         mode!=3 and (mode==2 or age>=due),term=term,streak=streak,age=age,mode=mode)

print(Counter(c["group"] for c in cases))
assert len(cases)==len({c["q"] for c in cases})==900
digest=hashlib.sha256(json.dumps(cases,sort_keys=True).encode()).hexdigest()
print("Case digest",digest)
batch = cases[len(results):]
payload=dict(lessons=lessons,rows=[{k:v for k,v in c.items() if k!="expected"} for c in batch])
out=json.loads(subprocess.check_output(["node",HERE/"tools.cjs"],input=json.dumps(payload),text=True))
assert len(out)==len(batch)
for case,(actual,ms) in zip(batch,out):
    group=case["group"]
    status="P" if actual==case["expected"] else "M"
    if status=="M" and actual and group in ("key","locator","reading","exam","path"):
        status="H"
    results.append(dict(group=group,status=status,ms=ms))
with open(sys.argv[1],"x") as f:
    json.dump(dict(digest=digest,results=results),f)
print(Counter((r["group"],r["status"]) for r in results))
