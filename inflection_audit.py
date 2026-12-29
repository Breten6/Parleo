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
