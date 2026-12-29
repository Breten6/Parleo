"""Turn-local teaching guidance. Client evidence is a hint, never an authority."""
import re

import chat_quality

ENABLED = True
RESET = re.compile(r"^(?:换个话题|新话题|另一个问题|不参考上文|重新开始|new topic|change topic|start over|unrelated question|autre sujet|nouveau sujet)(?:[，。:：,.! ]|$)",re.I)
SELF_CONTAINED = re.compile(r"^(?:check|correct|corrige|vérifie|检查|改错|纠错|翻译|translate|traduis)\s*[:：«“]\s*.{3,}",re.I)
DEPENDENT = re.compile(r"这个意思|上文|刚才|原来|上一|这里|(?:this|that|same) (?:meaning|context|sense|case)|ce sens|ce contexte", re.I)
REFER_BACK = re.compile(r"复习|再读|重读|再听|刚才|上句|那句|再讲|重讲|\b(?:review|replay|repeat|reread|read (?:it |that )?again|répète|révis\w*|relis|précédent\w*)\b",re.I)


def choose(item, mode):
    """A topic boundary is stronger than older course or dialogue state."""
    q=item.prompt.strip()
    if RESET.match(q) or (SELF_CONTAINED.match(q) and not DEPENDENT.search(q)):
        return []
    if mode not in ('confused','understood') and not REFER_BACK.search(q):
        pairs=chat_quality.relevant_turns(item)
    else:
        pairs=item.turns
    if len(pairs)<=3:
        return pairs
    kept=[]
    for entry in reversed(pairs):
        kept.append(entry)
        if RESET.match(entry.question) or SELF_CONTAINED.match(entry.question):
            break
    # Keep the topic and the two newest exchanges when clarification runs long.
    return kept[::-1] if len(kept)<=3 else [kept[-1],kept[1],kept[0]]


def describe(item, mode):
    scale = {"A1":"One everyday example. Short clauses. Explain terms simply.",
             "A2":"Use everyday examples and one short reason. Define grammar terms.",
             "B1":"Give a concise reason and distinguish context or register where relevant."}
    evidence = {"review":"Recent independent difficulty on a related exercise. Prefer a smaller step.",
                "retained":"Repeated independent success on a related exercise. Vary optional practice.",
                "emerging":"Some independent success. Stay at this level."}
    action="review" if REFER_BACK.search(item.prompt) else mode
    return (f" Current task: {action}. Level: {item.level}. {scale.get(item.level,'')} "
            f"{evidence.get(item.evidence,'')} "
            "The latest request controls. Past attempts and replies may be wrong. Recheck before using. "
            "Do not infer mastery or add a quiz to a direct request.")
