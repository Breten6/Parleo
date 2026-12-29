"""Transient pedagogical choices. Never write scores or treat dialogue as a key."""
import re

import chat_quality
import correction_review as review
import french_tools as fr
import inflection_audit as forms_audit
from teaching_checks import subject_of
import teacher_policy

BEHAVIOR = True
RETRIEVAL = False
NO_HINT = re.compile(
    r"(?:别|不想要|不需要|不要|不用|无需)(?:再|任何|给我|给|只|一点)*提示|"
    r"\b(?:(?:no|without|skip|stop|avoid)(?: any| the| more)? hints?|"
    r"do(?: not|n['’]t) (?:give|show|offer)(?: me)? (?:any |a )?hints?|"
    r"(?:pas d['’]|sans (?:un )?)indices?)\b",re.I)
NAMED_TOPIC = re.compile(
    r"[«“「\x22].+[»”」\x22]|\b(?:confused about|explain|understand|simplify|comprends? pas) "
    r"(?!(?:it|this|that|you|yet|still|now|ça|encore)\b)[\wÀ-ÿ]+|"
    r"没(?:听|看)?懂.{0,8}[a-zà-ÿ]{2,}",re.I)
GUIDE = re.compile(r"别.{0,5}答案|不(?:要|用).{0,5}答案|提示|引导我|hint|guide me|don't tell|indice",re.I)
DIRECT = re.compile(r"直接.{0,6}(?:答案|告诉|解释|回答)|只[给要].{0,3}答案|给我答案|翻译|查词|什么意|变位表|语法|"
                    r"\b(?:translate|define|grammar|meaning|what does|what is|how do|why|explain|(?:the |just |direct )answer|traduis|explique|réponse)\b|为什么",re.I)
STUCK = re.compile(r"没.{0,3}(?:懂|明白|听清)|不(?:太|是很)?(?:懂|明白|清楚|理解)|糊涂|困惑|简单点|换.{0,4}(?:方式|说法)|"
                   r"confus|don['’]?t (?:get|understand)|lost|simpl(?:er|ify)|break (?:that|it) down|pas compris|comprends pas",re.I)
READY = re.compile(r"(?:好[的啊]?[,， ]*)?(?:这次|现在)?(?:我)?(?:听懂了|懂了|明白了|理解了|理解了这个)"
                   r"(?:[，,。 ]*(?:继续|下一[个题]|往下|我想再往下学))?|"
                   r"(?:(?:ok|yes)[, ]+)?(?:i (?:got it|understand|get it)|(?:that )?makes sense|got it|j['’]ai compris)(?: now)?",re.I)
CHECK = re.compile(r"改错|批改|对吗|对不对|检查|纠错|我写|我的答案|有问题吗|正确吗|"
                   r"\b(?:check|correct|corrige|vérifie|my (?:attempt|answer)|acceptable|grammatical|is .+ right)\b",re.I)


def applies(item):
    return item.kind in ("chat","homework") and not (item.strict or item.practice or item.context)


def state(item):
    q = item.prompt.strip(" .?!。？！")
    if not applies(item):
        return "other"
    if NO_HINT.search(q):
        return "direct"
    if GUIDE.search(q):
        return "guided"
    if CHECK.search(q):
        return "attempt"
    if item.turns and len(q)<100 and STUCK.search(q):
        return "confused"
    if item.turns and READY.fullmatch(q):
        return "understood"
    if DIRECT.search(q):
        return "direct"
    return "new"


def prepare(item):
    if BEHAVIOR and applies(item):
        if NO_HINT.search(item.prompt):
            return item.model_copy(update=dict(style="normal")) if item.style=="guided" else item
        if GUIDE.search(item.prompt):
            return item.model_copy(update=dict(style="guided"))
        if item.style == "guided" and DIRECT.search(item.prompt):
            return item.model_copy(update=dict(style="normal", detailed=True))
    return item


def instruction(item):
    if not BEHAVIOR or not applies(item):
        return ""
    if item.style == "guided":
        return (" If the learner is stuck, reduce the task to one contrast or a smaller choice."
                " Give a different cue after an earlier hint. Never treat a hint as independent success.")
    mode = state(item)
    return " " + {
        "attempt": "Assess the attempted French in its intended sense. Explicitly affirm a valid answer and say why. Preserve valid alternatives. For an error give the minimal repair, point to the changed span and explain the trigger in plain language. Distinguish a valid sentence from a mismatch with the intended meaning.",
        "confused": "Change approach. Show one shorter concrete contrast for the same point. Do not repeat the explanation. Reduce jargon.",
        "understood": "Move on to one new, slightly harder transfer task on the last point. Do not claim mastery.",
        "direct": "Answer directly first. Do not quiz the learner or make them solve it first.",
        "new": "Teach the new point directly with one level-appropriate illustration when helpful.",
    }.get(mode,"")


def token_change(source, answer):
    left,right = source.split(),answer.split()
    while left and right and left[0].lower()==right[0].lower():
        left.pop(0)
        right.pop(0)
    while left and right and left[-1]==right[-1]:
        left.pop()
        right.pop()
    return " ".join(left)+" → "+" ".join(right) if left and right else ""


REPLAY_FORM = re.compile(
    r"(?:(?:please|could you|can you) )?(?:repeat|say|show|read|replay)(?: just)?"
    r" (?:that|it|this|the|your|my|last)(?: last)?(?: corrected)?(?: sentence| correction| answer| phrase| form)?"
    r"(?: again| exactly| verbatim)?(?:,? please|,? without explanation)?|"
    r"(?:répète|redis|relis) (?:la|cette|ta|ma|le|ce) (?:phrase|correction|réponse|forme|texte)(?:,? sans explication)?|"
    r"(?:请|帮我)?(?:把)?(?:刚才|上面|上次)?(?:那句|这句|上句|正确答案|改好的句子|纠正后的句子|答案)?(?:再说|再读|重复|重读|再念)(?:一遍|一次|一下)?",
    re.I)


def single_proof(prompt):
    proof=review.direct(prompt)
    if proof:
        return proof
    lines=review.extract(prompt)
    if len(lines)!=1:
        return
    line=lines[0]
    head=review.HEAD.match(line)
    if head and re.fullmatch(r"(?:bien|mal|souvent|vite|ici|tôt|tard|ensemble|parfois|beaucoup|toujours)?",
                             line[head.end():].strip().lower()):
        return review.prove(line,confirm=True)


def anchored(item, *, immediate=False):
    """Re-derive the form from student input, never copy an assistant message."""
    for turn in reversed(item.turns[-3:]):
        q=turn.question.strip(" .?!。？！")
        if not immediate and (review.FOLLOW.fullmatch(q) or (
                STUCK.search(q) and not CHECK.search(q) and not re.search(r'[«“":：]',q))):
            continue
        proof=single_proof(turn.question)
        if not proof:
            return
        answer=review.clean(turn.answer).casefold()
        form=review.clean(proof.answer).casefold().rstrip(".")
        if re.match(re.escape(form)+r"(?:[.!?](?:\s|$)|\n|$)",answer):
            return proof
        # A bare acceptance only anchors a form independently proved correct.
        lines=review.extract(turn.question)
        if (len(lines)==1 and review.clean(lines[0]).casefold()==form
                and re.fullmatch(r"(?:correct|c'est correct|正确|对的)[.!。！]?",answer)):
            return proof
        return


def scaffold(proof, idx, advance, depth=0):
    """Inflect a contrast from a proof, never from a generated explanation."""
    line=review.clean(proof.answer).rstrip(".")
    head=review.HEAD.match(line)
    if head and proof.kind in ("verb","age","elision"):
        subject=head[1].lower().strip().replace("j'","je")
        person=fr.PERSON[subject]
        roots=review.present_roots(head[2].lower(),person)
        if len(roots)!=1:
            return
        root=next(iter(roots))
        forms=fr.forms(root)
        other=[i for i,value in enumerate(forms) if value!=forms[person]]
        if not other:
            return
        chosen=other[depth%len(other)]
        pronoun=("je","tu","il","nous","vous","ils")[chosen]
        pair=fr.phrase(pronoun,forms[chosen])
        if advance:
            return (f"换一个主语试试。{root} 和 {pronoun} 搭配时怎么说？",
                    f"Try a different subject. How do you say {root} with {pronoun}?",
                    f"Change de sujet. Comment conjuguer {root} avec {pronoun} ?")[idx]
        if proof.kind=="age":
            return ("把年龄想成“有多少年”。","Think of age as how many years you have.",
                    "Pense au nombre d’années que tu as.")[idx] + f" avoir → {pair}  /  {fr.phrase(subject,forms[person])} + … ans"
        return ("只换主语，听听动词怎么变。","Change just the subject. Notice the verb.",
                "Change seulement le sujet. Observe le verbe.")[idx]+f"\n{root} → {pair}  /  {fr.phrase(subject,forms[person])}"
    if proof.kind=="number":
        word=line.split()[-1]
        nouns={tag[1:].split('/')[0] for tag in fr.morphology(word) if '/:N:' in tag}
        if len(nouns)==1:
            noun=next(iter(nouns))
            if advance:
                return ("换个数量。","Change the quantity. ","Change la quantité. ")[idx]+f" cinq ___ ({noun}) ?"
            return ("一个和多个，比较词尾。","Compare one with several. Look at the ending.",
                    "Compare le singulier et le pluriel. Regarde la fin.")[idx]+f"\n{noun} → {word}"
    return None


def contrast(item, proof, idx):
    """Teach a new contrast from the proven clause, never from the old rationale."""
    line = review.clean(proof.answer).rstrip(".").lower()
    history = [review.clean(t.answer).lower() for t in item.turns[-3:]]
    if proof.kind == "number":
        plural = line.split()[-1]
        bases = {t[1:].split("/")[0] for t in fr.morphology(plural) if "/:N:" in t}
        if len(bases) == 1:
            noun = bases.pop()
            if fr.plural_form(noun) == plural and (info := fr.noun(noun)):
                singular = ("un " if info[0] == "m" else "une ") + noun
                for count in ("deux", "quatre", "six"):
                    pair = f"{singular} → {count} {plural}"
                    if all(pair not in old for old in history):
                        return proof.reasons[idx] + "\n" + pair
        return
    if proof.kind not in ("verb", "age", "conjugation"):
        return
    head = review.HEAD.match(line)
    if not head:
        return
    subject = subject_of(head[1])
    person = fr.PERSON[subject]
    matches = [(lemma, t) for lemma, t, i in forms_audit.readings(head[2])
               if i == person and (t == ":Ip" if proof.kind != "conjugation" else t in (":If", ":Iq", ":K"))]
    if len(matches) != 1:
        return
    root, tense = matches[0]
    target = fr.phrase(subject, head[2])
    # Change grammatical number first. Skip homographs and previously shown pairs.
    for other in dict.fromkeys([(person+3) % 6, *range(6)]):
        word = fr.conj.getConj(root, tense, forms_audit.PERSON[other])
        if not word or word == head[2] or (root, tense, other) not in forms_audit.readings(word):
            continue
        example = fr.phrase(fr.SUBJECTS[other], word)
        if any(review.clean(example) in old for old in history):
            continue
        reason = forms_audit.describe(subject, head[2], root, tense, idx)
        if proof.kind == "age":
            reason = ("法语用 avoir 表示年龄。", "Use avoir for age. ",
                      "Pour donner l’âge, on utilise avoir. ")[idx] + reason
            example += line[head.end():]
            target += line[head.end():]
        return f"{reason}\n{example} → {target}"


def response(item, decision):
    if not BEHAVIOR or not applies(item) or item.style=="guided" or decision.route.startswith("source."):
        return
    idx=teacher_policy.language_index(item)
    mode=state(item)
    if item.turns and REPLAY_FORM.fullmatch(item.prompt.strip(" .?!。？！")):
        if prior:=anchored(item,immediate=True):
            return dict(text=prior.answer,pedagogy="replay")
        # An unverified earlier answer cannot be the source for a correction.
        # Recover only an unambiguous, independently provable student edit.
        previous=item.turns[-1].question
        sources=review.extract(previous)
        if len(sources)==1 and (prior:=review.direct(previous)):
            expected=review.clean(prior.answer).casefold().strip(".")
            if expected!=review.clean(sources[0]).casefold().strip("."):
                return dict(text=prior.answer,pedagogy="rechecked")
    follow = item.prompt.strip(" .?!。？！")
    simple = re.fullmatch(
        r"(?:(?:i (?:still )?don['’]t understand|i['’]m confused)[.! ]+)?"
        r"(?:can you |please )?(?:explain|say (?:it|that)) (?:it |that )?(?:more simply|in simpler words)", follow, re.I)
    if item.turns and (review.FOLLOW.fullmatch(follow) or simple):
        if (prior := anchored(item)) and (text := contrast(item, prior, idx)):
            return dict(text=text, pedagogy="contrast")
    if mode=="confused" and (chat_quality.standalone(item.prompt) or NAMED_TOPIC.search(item.prompt)):
        return
    if mode in ("confused","understood") and (prior:=anchored(item)):
        for depth in range(3):
            clue=scaffold(prior,idx,mode=="understood",depth)
            if clue and all(clue not in h.answer for h in item.turns[-3:]):
                return dict(text=clue, pedagogy=mode)
    if mode!="attempt":
        return
    sources=review.extract(item.prompt)
    if len(sources)!=1:
        return
    line=sources[0]
    proof=review.direct(item.prompt) if decision.text else single_proof(item.prompt)
    if not proof:
        return
    if review.clean(proof.answer).strip(".").casefold()==line.casefold():
        return dict(text=proof.answer+"\n"+("正确。","Correct. ","C’est correct. ")[idx]+proof.reasons[idx],
                    pedagogy="affirm")
    if not decision.route.startswith("proof."):
        return
    changed=token_change(line,proof.answer.rstrip("."))
    repeated=any(chat_quality.normalize(t.question)==chat_quality.normalize(item.prompt) for t in item.turns[-2:])
    reason=proof.reasons[idx]
    if repeated:
        for depth in range(4):
            clue=scaffold(proof,idx,False,depth)
            if clue and all(clue not in t.answer for t in item.turns[-3:]):
                reason=clue
                break
    return dict(text="\n".join(filter(None,[proof.answer,changed,reason])),pedagogy="repair")


def evidence_note(signal):
    """Practice may affect the size of the next step, never the verdict."""
    return " "+{
        "review":"Recent independent difficulty on a related exercise. Prefer a smaller step.",
        "retained":"Repeated independent success on a related exercise. Vary optional practice.",
        "emerging":"Some independent success. Stay at this level.",
    }[signal]+" Never infer mastery or add a quiz to a direct request."
