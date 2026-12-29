"""Resolve a bounded edit against the latest verified French form, never a profile."""
from dataclasses import dataclass
import re
import unicodedata

import french_tools as fr
import teaching_checks


@dataclass(frozen=True)
class Frame:
    lemma: str
    tense: str
    subject: str | None
    complement: str = ""


TENSES = {
    ":If": r"简单将来时?|将来时|simple future(?: tense)?|future(?: tense)?|futur simple",
    ":Iq": r"未完成过去时?|imperfect(?: tense)?|(?:l')?imparfait",
    ":Ip": r"(?:直陈式)?现在时|present(?: tense)?|présent",
}
SUBJECTS = {
    "第一人称单数":"je", "第二人称单数":"tu", "第一人称复数":"nous", "第二人称复数":"vous",
    "我们":"nous", "你们":"vous", "他们":"ils", "她们":"elles",
    "我":"je", "你":"tu", "她":"elle", "他":"il", "您":"vous",
}
FILLER = set(("now then and what how about switch to change replace only the tense subject use "
              "instead with please as in for conjugate et pour au à avec conjugue conjuguer").split())


def normalize(text):
    return unicodedata.normalize("NFC",text).casefold().replace("’","'").strip(" 。.？！!?")


def edit_parts(prompt):
    """Consume the whole instruction. Leave explanations and mixed requests to the tutor."""
    q=normalize(prompt)
    if len(q)>140:
        return
    if not re.search(r"[a-zà-ÿ]|变位|主语|改成|换成|人称|将来|过去|现在时|改为|那.+呢",q):
        return
    q=re.sub(r"请帮我|帮我|我想要|我想|请|主语|人称不变|时态不变|动词不变|时态|变位|改为|变成|换为|改成|换成|把|用|那|再|呢|的|吧|然后", " ",q)
    q=re.sub(r"\b(?:what if|if the subject is|si le sujet est|avec le pronom|the pronoun|keeping the object|au pluriel|au singulier|mets la phrase|la phrase)\b|保留(?:地点|宾语|其他部分)", " ", q)
    q=re.sub(r"(?:变为|换到|切换到)?\s*第三人称复数\s*(?=ils\b|elles\b)", " ", q)
    q=re.sub(r"(?:变为|换到|切换到)?\s*第三人称单数\s*(?=il\b|elle\b|on\b)", " ", q)
    tenses=[]
    for tense,pattern in TENSES.items():
        q,n=re.subn(pattern," ",q)
        if n:
            tenses.extend([tense]*n)
    for key,subject in SUBJECTS.items():
        q=q.replace(key," "+subject+" ")
    tokens=[x for x in re.split("[ ,，。?？]+",q) if x and x not in FILLER]
    people=[x for x in tokens if x in fr.PERSON]
    rest=[x for x in tokens if x not in fr.PERSON]
    if rest==["is"] and people and "subject" in prompt.lower():
        rest=[]
    if len(people)>1 or len(tenses)>1 or len(rest)>1 or not (people or tenses):
        return
    if rest and (not re.fullmatch(fr.WORD,rest[0]) or not fr.forms(rest[0])):
        return
    return (rest or [None])[0],(tenses or [None])[0],(people or [None])[0]


def anchor(turn):
    text=turn.answer.strip()
    lines=text.splitlines()
    if not lines:
        return
    if lines[-1]=="Grammalecte" and " · " in lines[0]:
        lines=lines[1:-1]
    if len(lines)==2 and lines[-1]=="Grammalecte":
        lines=lines[:1]
    if len(lines)==1:
        clause=fr.simple_clause(lines[0])
        if clause:
            subject,lemma,tense,tail=clause
            # Preserve proper nouns and punctuation. Only the verb and subject can change.
            if tail:
                tail=lines[0].rstrip(" .!")[-len(tail):]
            return Frame(lemma,tense,subject,tail)
    # A full table may provide the lemma and tense, but no chosen subject.
    request=fr.parse_inflection(turn.question)
    if request and len(lines)>=6:
        lemma,tense,_=request
        if all(any(re.search(r"(?<![a-zà-ÿ])"+re.escape(form)+r"(?![a-zà-ÿ])",line.lower())
                   for line in lines) for form in fr.forms(lemma,tense)):
            return Frame(lemma,tense,None)


def resolve(item):
    if item.context or not item.turns or item.style=="guided" or item.strict:
        return
    parts=edit_parts(item.prompt)
    infinitive=re.fullmatch(r"(?:动词)?(?:原形|不定式)(?:是什么|呢)?|quel est (?:son|l') ?infinitif|(?:give|show) (?:its|the) infinitive",normalize(item.prompt))
    if not parts and not infinitive:
        return
    base=anchor(item.turns[-1])
    if infinitive:
        if base:
            return base.lemma+" · Grammalecte"
        return
    lemma,tense,subject=parts
    if not base and not (lemma and subject):
        return
    if not subject and not base.subject:
        return
    subject=subject or base.subject
    new_verb=lemma and (not base or lemma!=base.lemma)
    tense=tense or (":Ip" if not base else base.tense)
    lemma=lemma or base.lemma
    table=fr.forms(lemma,tense)
    if not table:
        return
    tail="" if new_verb else base.complement
    if tail and (lemma in {"être","avoir","rester","devenir","sembler"} or
                 re.search(r"\b(?:hier|demain|jadis|depuis|aujourd’hui|lundi)\b",tail,re.I)):
        return
    stem=fr.phrase(subject.capitalize(),table[fr.PERSON[subject]])
    if tail:
        result=stem+tail+"."
        try:
            if teaching_checks.example(result)==result:
                return result
        except teaching_checks.Rejected:
            return
    else:
        lang={"English":1,"French":2}.get(item.response_language(),0)
        return f"{lemma} · {fr.TENSES[tense][lang]}\n{stem.lower()}\nGrammalecte"
