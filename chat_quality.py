"""Limit stale context and catch copied tutoring prose without dropping exercise rows."""
import re
import unicodedata

FOLLOWUP = re.compile(
    r"它|这句|这里|这[个些种道]|那[个些种道]|刚才|之前|上[一面次]|前面|继续|再[给来举说讲]|换[个成]|改成|"
    r"为什么[呢啊]?[？?]?$|第[一二三四五六七八九十\d]+|对吗|不对|没懂|^什么意思|"
    r"上句|上文|那句|这一句|那一句|简单一点|详细一点|再简单|呢[？?]?$|"
    r"\b(?:this|that|it|those|them|these|above|previous|another|instead|again|same|"
    r"which|the second|the first|last sentence|what about|how about|and you|more|simpler|cela|ça|encore|précédent)\b", re.I)
REPEAT = re.compile(r"原样|照抄|重复一遍|再说一遍|原文照读|\b(?:repeat verbatim|repeat exactly|repeat that|say that again)\b",re.I)
FRESH = re.compile(r"换个|换一|另[一外举]|再[举给来]|不要重复|\b(?:another|different|new example|autre exemple)\b",re.I)


def new_example(prompt):
    return re.fullmatch(
        r"(?:请|帮我)?(?:再|另|换)(?:给我|给|举|来|换)?一?个?(?:新的?)?(?:例句|例子|示例)|"
        r"(?:please )?(?:give me )?another example(?: please)?|un autre exemple",
        prompt.strip(" 。！!.?？"), re.I)


def normalize(text):
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFC", text).casefold())


def standalone(prompt):
    q = prompt.strip()
    if re.search(r"^(?:换个话题|新话题|另一个问题|不参考上文|重新开始|new topic|change topic|start over|unrelated question|autre sujet|nouveau sujet)(?:[，。:：,.! ]|$)",q,re.I):
        return True
    if new_example(q) or FOLLOWUP.search(q) or REPEAT.search(q) or FRESH.search(q):
        return False
    if re.fullmatch(r"(?:why|how|explain|simplify|yes|no|pourquoi|oui|non|nous|vous|je|tu|ils?|elles?)[ ?!]*",q,re.I):
        return False
    return bool(re.search(
        r"[«“「\u0022].+[»”」\u0022]|(?:请|帮我)?(?:写句子|造句|翻译成法语|纠错|改错)|"
        r"^(?:explain|compare|translate|define|correct|conjugate|what does|what is|how to use|explique|traduis)\s+|"
        r"^[a-zà-öø-ÿœ’-]+[.]?$|[一-鿿].*[a-zà-öø-ÿœ]{2}|[a-zà-öø-ÿœ]{2}.*[一-鿿]", q, re.I))


def relevant_turns(item):
    if standalone(item.prompt):
        return []
    kept = []
    for turn in reversed(item.turns):
        if normalize(turn.question) == normalize(item.prompt) and not (new_example(item.prompt) or FRESH.search(item.prompt) or REPEAT.search(item.prompt)):
            continue
        kept.append(turn)
        if standalone(turn.question):
            break
    return kept[::-1]


def previous_examples(text):
    numbered = re.findall(r"(?m)^\d+[.)] +(.+)$", text)
    return numbered[:2] or [s for s in text.splitlines() if re.match(r"^[A-Za-zÀ-ÿŒœ]", s)][:2]


def examples(text):
    return [normalize(x) for x in re.findall(r"(?m)^\s*\d+[.)]\s+([^\n]+)",text)]


def resembles(a,b):
    if min(len(a),len(b)) < 22:
        return False
    if a==b:
        return True
    if min(len(a),len(b)) < 60:
        return False
    left = {a[i:i+5] for i in range(len(a)-4)}
    right = {b[i:i+5] for i in range(len(b)-4)}
    return len(left & right) >= .8 * max(len(left),len(right))


def repeated(item, text):
    """Check generated tutoring text only. Identical stems and short forms are legitimate."""
    lines = [normalize(line) for line in text.splitlines() if line.strip()]
    if len(lines) == 2 and lines[0] == lines[1] and len(lines[0]) >= 6:
        return True
    rows = examples(text)
    if len(rows)!=len(set(rows)):
        return True
    paragraphs = [normalize(x) for x in re.split(r"\n+|(?<=[。！？!?])\s*|(?<=\.)\s+",text)]
    substantial = [s for s in paragraphs if len(s)>=12]
    if len(set(substantial))!=len(substantial):
        return True
    if REPEAT.search(item.prompt):
        return False
    candidate = normalize(text)
    fresh = new_example(item.prompt) or FRESH.search(item.prompt)
    for prior in item.turns[-3:]:
        if fresh:
            # Numbered examples can become an unnumbered line in a short follow-up.
            old = {normalize(line) for line in previous_examples(prior.answer)}
            candidates = previous_examples(text)
            if new_example(item.prompt):
                candidates = candidates[:1]
            if any(normalize(line) in old for line in candidates):
                return True
        if resembles(candidate,normalize(prior.answer)):
            return True
        common = set(rows).intersection(examples(prior.answer))
        if len(common)>=2 or (common and fresh):
            return True
    return False
