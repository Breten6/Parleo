"""Verify finite forms independently of generated explanations and learner history."""
from functools import lru_cache
import re

import french_tools as fr
import teaching_checks as checks

NAMES = {
    **fr.TENSES,
    ":K": ("条件式现在时", "present conditional", "conditionnel présent"),
    ":Sp": ("虚拟式现在时", "present subjunctive", "subjonctif présent"),
    ":Is": ("简单过去时", "simple past", "passé simple"),
}
PERSON = (":1s", ":2s", ":3s", ":1p", ":2p", ":3p")
LABELS = {
    ":Ip": r"present(?: indicative| tense)?|présent(?: de l'indicatif)?|(?:直陈式)?现在时",
    ":Iq": r"imperfect(?: tense)?|imparfait|未完成过去时",
    ":If": r"(?:simple )?future(?: tense)?|futur simple|简单将来时",
    ":K": r"(?:present )?conditional(?: tense)?|conditionnel(?: présent)?|条件式(?:现在时)?",
    ":Sp": r"(?:present )?subjunctive|subjonctif(?: présent)?|虚拟式(?:现在时)?",
    ":Is": r"simple past|passé simple|简单过去时",
}
LABEL = "(?:" + "|".join(LABELS[k] for k in (":Sp", ":K", ":Ip", ":Iq", ":If", ":Is")) + ")"
WORD = checks.WORD


@lru_cache(maxsize=2048)
def readings(word):
    """Cross-check dictionary tags with the actual paradigm, keeping ambiguity."""
    result = set()
    for tag in fr.morphology(word):
        if "/:V" not in tag:
            continue
        lemma = tag[1:].split("/")[0]
        for tense in NAMES:
            if tense not in tag:
                continue
            for i, key in enumerate(PERSON):
                if key in tag and fr.conj.getConj(lemma, tense, key) == word:
                    result.add((lemma, tense, i))
    return frozenset(result)


def tag_of(label):
    return next(code for code, pattern in LABELS.items() if re.fullmatch(pattern, label))


# Anchor claims locally. Do not infer the tense of a construction from its auxiliary.
ASSERT = re.compile(
    rf"(?<![a-zà-ÿ'])({WORD})\s*(?:is (?:conjugated )?(?:in )?(?:the )?|"
    rf"est (?:conjugué )?(?:au |à l'|le |l')?|是|用了|为|用的是)\s*"
    rf"({LABEL})(?![a-zà-ÿ]| participle| perfect| progressive| continuous| proche| composé)"
    rf"(?:(?:(?: form)? of (?:the verb )?| (?:du verbe |de |d'))({WORD}))?")
PERSON_ASSERT = re.compile(
    rf"(?<![a-zà-ÿ'])({WORD})\s*(?:is (?:the )?|est (?:à )?(?:la )?|是|为)"
    r"(first|second|third|première|deuxième|troisième|第一|第二|第三)"
    r"(?:[ -]person[ -]| personne du |人称)(singular|plural|singulier|pluriel|单数|复数)")


def validate(text):
    """Reject explicit contradictions only. A match is never a score or proof."""
    low = re.sub(r'[«»“”"\x60*]', "", text.lower().replace("’", "'"))
    for assertion in (ASSERT, PERSON_ASSERT):
        for m in assertion.finditer(low):
            if (m[1] in fr.PERSON or m[1] in {"as", "a", "est", "fait", "is", "it"} and
                    not re.search(r'[«“"\x60*]' + m[1] + r'[»”"\x60*]', text, re.I)):
                continue
            if re.search(r"(?:\b(?:whether|if|si|that|say|think|wrong|incorrect|example)|错误|误以为|不是)\s*[:：]?\s*$",
                         low[max(0, m.start()-24):m.start()]):
                continue
            if re.match(r"[^.!。！?\n？]*[?？]", low[m.end():]):
                continue
            options = readings(m[1])
            if not options:
                continue
            if assertion is PERSON_ASSERT:
                index = ("first", "second", "third", "première", "deuxième", "troisième",
                         "第一", "第二", "第三").index(m[2]) % 3
                index += 3 if m[3] in ("plural", "pluriel", "复数") else 0
                valid = any(i == index for _, _, i in options)
            else:
                valid = any(t == tag_of(m[2]) and (not m[3] or lemma == m[3]) for lemma, t, _ in options)
            if not valid:
                raise checks.Rejected(f"Recheck the tense, lemma and person of {m[1]} against its conjugation. "
                                      "Distinguish a finite form from the construction it introduces.")


# Require one complete, unambiguous task. A second request or a context
# attachment belongs to the normal teaching pipeline.
QUESTION = re.compile(
    r"(?:what (?:tense|verb tense) is(?: used in)?|(?:identify|explain) the tense (?:in|of)|"
    r"quel est le temps (?:de|dans)|à quel temps est|分析时态|判断时态|什么时态)\s*:?\s*@|"
    r"@\s*(?:是|用的(?:是)?|用的是哪种|属于)?(?:什么|哪个|哪种)时态|"
    rf"is @ (?:in )?(?:the )?({LABEL})|@\s*是\s*({LABEL})吗|"
    rf"(?:est-ce que )?@\s+(?:est|est-il) (?:au |à l')({LABEL})")
CLAUSE = re.compile(rf"{checks.SUBJECT}({WORD})(?: (.+))?")
QUOTED = re.compile(r'[«“"]([^«»“”"]+)[»”"]')
EXTRA = re.compile(r"[?？.。,，!！ ]+(?:please )?(?:explain(?: why)?|why|explique[z]?|pourquoi|请?解释(?:一下)?|为什么)$")


def parse(prompt):
    q = prompt.lower().strip(" .?!。？！").replace("’", "'")
    if len(q) > 200 or "@" in q:
        return
    q = EXTRA.sub("", q)
    quotes = QUOTED.findall(q)
    if len(quotes) == 1:
        line = quotes[0].strip(" .!")
        wrapper = QUOTED.sub("@", q)
    elif match := re.fullmatch(
            rf"(.+?)(?:\s|:|：)({checks.SUBJECT}{WORD}(?: {WORD}){{0,2}})", q):
        line, wrapper = match[2], match[1] + " @"
    else:
        return
    if (question := QUESTION.fullmatch(wrapper)) and (m := CLAUSE.fullmatch(line)):
        label = next((tag_of(x) for x in question.groups() if x), None)
        subject = checks.subject_of(m[1])
        if fr.phrase(subject, m[2]).replace("’", "'") == line[:m.end(2)]:
            return subject, m[2], m[3], label


def describe(subject, verb, lemma, tense, idx):
    label = NAMES[tense][idx]
    person = fr.PERSON[subject]
    number = ("单数", "singular", "singulier") if person < 3 else ("复数", "plural", "pluriel")
    ordinal = (("第一", "first", "première"), ("第二", "second", "deuxième"),
               ("第三", "third", "troisième"))[person % 3][idx]
    return (f"{lemma} 的{label}。主语 {subject} 对应{ordinal}人称{number[0]}形式 {verb}。",
            f"{label.capitalize()} of {lemma}. With {subject}, the {ordinal} person {number[1]} form is {verb}.",
            f"{label.capitalize()} du verbe « {lemma} ». Avec « {subject} », on écrit « {verb} » "
            f"à la {ordinal} personne du {number[2]}.")[idx]


def construction(lemma, tail, idx):
    if not tail:
        return
    infinitive = re.sub(r"^(?:de |d')", "", tail)
    if any("/:V" in t and ":Y" in t for t in fr.morphology(infinitive)):
        if lemma == "aller" and infinitive == tail:
            return ("近将来时。aller 用现在时，后接动词原形。",
                    "Near future. Use the present of aller followed by an infinitive.",
                    "Futur proche. On utilise aller au présent suivi d’un infinitif.")[idx]
        if lemma == "venir" and infinitive != tail and tail == ("d'" if fr.elides(infinitive) else "de ") + infinitive:
            return ("最近过去时。venir 用现在时，后接 de 和动词原形。",
                    "Recent past. Use the present of venir followed by de and an infinitive.",
                    "Passé récent. On utilise venir au présent suivi de « de » et d’un infinitif.")[idx]
    if lemma == "avoir" and any(re.search(r"/:V[^:]*a:Q:.*:m:[si]", t) for t in fr.morphology(tail)):
        return ("复合过去时。avoir 是现在时助动词，后面是过去分词。",
                "Passé composé. The auxiliary avoir is in the present and the next word is a past participle.",
                "Passé composé. L’auxiliaire avoir est au présent et le mot suivant est un participe passé.")[idx]


def answer(item, idx):
    if item.context or item.practice or item.strict or item.style == "guided":
        return
    if not (request := parse(item.prompt)):
        return
    subject, verb, tail, proposed = request
    person = fr.PERSON[subject]
    matches = {(lemma, tense) for lemma, tense, i in readings(verb) if i == person}
    main = [(root, t) for root, t in matches if t not in (":Sp", ":Is")]
    if len(main) != 1:
        return
    root, tense = main[0]
    if any(lemma != root for lemma, _ in matches):
        return
    pair = fr.phrase(subject, verb)
    fact = describe(subject, verb, root, tense, idx)
    if tail:
        if proposed or tense != ":Ip" or not (note := construction(root, tail, idx)):
            return
        tail = tail.replace("'", "’")
        return f"{pair} {tail}\n{note}\n{fact}"
    if proposed:
        if (root, proposed) in matches:
            if proposed != tense:
                return
            fact = ("是的。", "Yes. ", "Oui. ")[idx] + fact
        else:
            other = fr.conj.getConj(root, proposed, PERSON[person])
            if not other:
                return
            fact = ("不是。", "No. ", "Non. ")[idx] + fact
            fact += f"\n{NAMES[proposed][idx]} → {fr.phrase(subject, other)}"
    if len(matches) > 1:
        alternatives = " / ".join(NAMES[t][idx] for _, t in sorted(matches) if t != tense)
        fact += "\n" + (f"在其他语境中，{verb} 也可能是{alternatives}。",
                        f"In another context {verb} can also be {alternatives}.",
                        f"Dans un autre contexte, « {verb} » peut aussi être au {alternatives}.")[idx]
    return f"{pair}\n{fact}"
