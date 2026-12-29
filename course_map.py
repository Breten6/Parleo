"""Join the authenticated edition at request time. No learner data or generated citations."""
import json
from functools import lru_cache
import re

import french_tools as fr
import lesson_search
import workbook_index


PATTERNS = {
    "Possessives": r"\b(?:ma|ta|sa|mon|ton|son|mes|tes|ses|votre|notre|leurs)\s+\w",
    "Negation": r"\b(?:ne |n['’]).{1,32}\b(?:pas|plus|jamais)\b",
    "Questions": r"\b(?:où|comment|quand|pourquoi|combien|quelle?s?|est-ce)\b.*\?",
    "Articles": r"\b(?:le|la|les|un|une|des)\s+\w",
    "Contractions": r"\b(?:au|aux)\s+\w",
    "Être": r"\b(?:je suis|nous sommes|vous êtes|ils sont|elles sont)\b",
    "Avoir": r"\b(?:j['’]ai|tu as|nous avons|vous avez|ils ont|elles ont)\b",
    "Aller": r"\b(?:je vais|tu vas|nous allons|vous allez|ils vont|elles vont)\b",
    "Faire": r"\b(?:je fais|vous faites|nous faisons|ils font|elles font)\b",
    "Numbers & time": r"\b\d+\s*(?:h|heures?)\b",
}


@lru_cache(maxsize=4096)
def lexeme(term):
    word=term.lower().replace("’","'")
    data={"term":term}
    card=fr.cards().get(word)
    if card:
        data.update(ipa=card[0],en=card[1],zh=card[2],example=card[3])
    if not re.fullmatch(fr.WORD,word):
        return data
    if term.islower() and (info:=fr.noun(word)):
        data.update(gender=info[0],article=info[1])
    if term.islower() and (table:=fr.forms(word)):
        data["forms"]=table
        data["phrases"]=[fr.phrase(s,v) for s,v in zip(("je","tu","il","nous","vous","ils"),table)]
    if tags:=fr.describe(word):
        data["tags"]=tags
    return data


def build(root, lessons, student_pages, workbook_pages):
    try:
        tracks=json.loads((root/"references/index.json").read_text())
    except (ValueError,OSError):
        tracks=[]
    guide=workbook_index.load(root)
    units=[]
    for lesson in lessons:
        u,l=lesson["unit"],lesson["number"]
        pages=list(student_pages(lesson))
        queries=[(u,l,p) for p in pages]
        rows=[]
        for r in lesson_search.read_pages(root,queries):
            text=r["text"]
            if 3<=len(text)<=220 and not re.search(r"[\ufffd|{}<>]",text):
                rows.append(dict(text=text,pdf=r["pdf"],printed=r["printed"]))
        patterns=[]
        for name,pattern in PATTERNS.items():
            match=next((row for row in rows if re.search(pattern,row["text"],re.I)),None)
            if match:
                patterns.append(dict(topic=name,source=match))
        assignments=[]
        for p in workbook_pages(lesson):
            row=guide.pages.get(str(p["printed"])) if guide else None
            exercises=[]
            if row and p["pdf"]==row["pdf"]:
                for num,entry in row["exercises"].items():
                    keys=entry.get("keyPages") or [[row.get("answerPdf"),row.get("answerPrinted")]]
                    exercises.append(dict(number=num,mode=(entry.get("clip") or {}).get("mode","key"),
                                          keys=[a for a in keys if a and type(a[0]) is int and a[0]>0]))
            assignments.append(dict(**p,exercises=exercises))
        # Keep a vocabulary entry and an attested occurrence distinct.
        terms=[]
        for word in dict.fromkeys(lesson.get("terms",[])):
            pattern=r"(?<!\w)"+re.escape(word.replace("’","'"))+r"(?!\w)"
            example=next((r for r in rows if re.search(pattern,r["text"].replace("’","'"),re.I)),None)
            terms.append({**lexeme(word),"source":example})
        audio=[t for t in tracks if t.get("unit")==int(u) and t.get("lesson")==int(l)
               and type(t.get("id")) is int and (root/"references"/f'{t["id"]}.mp4').is_file()]
        units.append(dict(unit=u,number=l,title=lesson["title"],pages=pages if (root/"references/student.pdf").exists() else [],
                          words=terms,reviewed=bool(lesson.get("reviewed")),examples=rows,patterns=patterns,
                          tracks=audio,workbook=assignments))
    return units
