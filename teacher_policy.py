"""Preflight evidence requirements and route standalone French tutoring questions."""
from dataclasses import dataclass
import re

import french_tools as fr
import teaching_checks as checks
import verb_context
import correction_review
import inflection_audit


@dataclass(frozen=True)
class Decision:
    route: str
    text: str = ""
    instruction: str = ""


def language_index(item):
    return {"Simplified Chinese": 0, "English": 1, "French": 2}[item.response_language()]


def missing_source(item):
    """Page numbers, transcripts and personal records require actual evidence.

    The reply endpoint has no access to learner storage. The client resolves
    saved activities and textbook pages before asking this endpoint.
    """
    q = item.prompt.strip()
    if item.kind not in {"chat", "homework"} or item.context.strip() or item.style == "guided":
        return
    if re.search(r"怎么说|造句|翻译|如何表达|translate|how (?:to|do I) say|tradui[rs]|comment dire", q, re.I):
        return
    idx = language_index(item)
    page = re.search(r"(?:第\s*)?[\d一二三四五六七八九十百]+\s*页|页码|哪一?页|\b(?:pages?|p\.)\s*\d+|\b(?:which|what|quelle|exact) page\b", q, re.I)
    publication = re.search(r"教材|书上|练习册|课本|原文|官方答案|答案册|课文|textbook|workbook|book|manual|cahier|manuel|answer key|exact (?:line|quote|sentence)", q, re.I)
    if (page and publication) or re.search(r"page number|官方答案|答案册|official (?:answer|solution)|corrigé officiel", q, re.I):
        return Decision("source.book",(
            "这里没有可核对的教材原页。请选中对应课次并指定印刷页或 PDF 页，也可以附上题目截图。",
            "I can’t verify the page or official answer here. Select a lesson and specify the print or PDF page, or attach the exercise.",
            "Je ne peux pas vérifier la page ou le corrigé. Choisis la leçon et la page imprimée ou PDF, ou joins une capture."
        )[idx])
    personal = re.search(r"我|我的|上次|上周|昨天|昨晚|记录|\b(?:my|mine|I|last|yesterday|mon|mes|ma|hier)\b", q, re.I)
    metric = re.search(r"几分|多少分|分数|成绩|得分|得了多少|时长|多少分钟|多久|错了(?:多少|几)|(?:score|mark|grade|duration|mistakes?|minutes?|hours?|erreurs?|résultat)\b|how long", q, re.I)
    record = re.search(r"录音|音频|语音消息|\b(?:recording|voice note|audio file|enregistrement)\b", q, re.I)
    query = re.search(r"多少|多久|第几|几分|几次|什么|哪|记录|摘出|第一句|原话|转写|听写|发的|回放|[?？]|\b(?:what|how|which|show|tell|find|recall|give|quote|combien|quel|quelle)\b",q,re.I)
    if personal and query and (record or metric) and not re.search(r"建议|应该|计划|帮我改|should|recommend|correct my|how (?:can|do) I|give me a|plan|如何", q, re.I):
        return Decision("source.personal",(
            "当前对话没有可核对的原始记录。请从学习进度或历史记录中选中对应练习，或发来需要分析的内容。",
            "I don’t have that record here. Open the relevant attempt in Progress or share the source you want me to check.",
            "Je n’ai pas cette trace ici. Ouvre la séance dans ta progression ou partage le document à vérifier."
        )[idx])
    # Personal details need positive support. A person's name or hometown is not a biography.
    field = (
        (r"\bborn\b|birthplace|lieu de naissance|出生", r"\bborn\b|\bnée?\b|出生"),
        (r"phone number|telephone number|numéro de téléphone|电话|手机号码", r"\d[ .-]?\d[ .-]?\d"),
        (r"(?:mailing|email|home) address|邮箱|住址", r"@|\d+.{1,24}(?:rue|street|road|avenue)|住址"),
        (r"how old|quel âge|多少岁|几岁", r"\d+|ans\b|years? old|岁"),
        (r"姓什么|surname|family name", r"姓|surname|family name"),
        (r"what day did i|when did i|我哪天|我什么时候", r"\d+|day\b|昨天|今天|上周"),
        (r"languages? (?:does|do) .+ speak|speak at home|说什么语言", r"speak|parle|语言"),
        (r"which school|quelle école|哪所学校", r"school|university|college|école|学校"),
        (r"(?:parents|family) live|父母住", r"parents|family|父母"),
    )
    if len(q)<150 and not re.search(r"\d|@|[:：]",q) and (query or re.search(r"什么|哪天|where|quel âge",q,re.I)) and not re.search(
            r"例句|举例|造句|怎么|如何|why|explain|example|meaning|how do|comment |学法语|in french|say |«",q,re.I):
        prior = " ".join(t.question+" "+t.answer for t in item.turns)
        if any(re.search(k,q,re.I) and not re.search(v,prior,re.I)
               for k,v in field) and (item.turns or personal):
            return Decision("source.inference",(
                "现有信息不足以确认这项个人信息。请提供原句或对应记录。",
                "The available information does not establish that detail. Please share the relevant sentence or record.",
                "Cette information n’est pas précisée. Peux-tu fournir le passage ou le relevé correspondant ?"
            )[idx])
    evidence = item.turns[-1].answer if item.turns else ""
    # A location is never by itself evidence of identity, age or work.
    if evidence and re.search(r"住|居住|habite|vit à|lives? (?:in|at)|réside",evidence,re.I):
        field = re.search(r"国籍|哪国人|citizen(?:ship)?|nationalit[yé]|profession|métier|职业|工作是什么|job\b|occupation|how old|\bage\b|年龄|几岁",q,re.I)
        if field and not re.search(r"怎么|how (?:do|to)|comment |meaning|explain",q,re.I):
            place_only = re.fullmatch(r"[\w’' -]{1,45} (?:habite|vit|réside|lives?) (?:à|en|au|aux|in|at) [\w’' -]{1,48}[.!]?",evidence.strip(),re.I)
            if place_only or re.fullmatch(r"[\u4e00-\u9fff]{1,8}住在[\u4e00-\u9fff]{2,10}。?",evidence.strip()):
                return Decision("source.inference",(
                    "上文只说明了居住地，无法据此确定这项信息。请核对原文里是否另有说明。",
                    "The note only establishes residence. That detail is not stated and cannot be inferred from an address.",
                    "Seul le lieu de résidence est indiqué. On ne peut pas en déduire cette information."
                )[idx])


def plan(item):
    if item.kind not in ("chat","homework") or item.style=="guided" or item.strict:
        return Decision("general")
    if missing := missing_source(item):
        return missing
    q = item.prompt
    if fact := inflection_audit.answer(item, language_index(item)):
        return Decision("grammar.inflection", fact)
    if proof := correction_review.review(item):
        return Decision("proof."+proof.kind,proof.render(language_index(item)))
    if edit := transform(item):
        return Decision("grammar.transform",edit)
    if form := verb_context.resolve(item):
        return Decision("grammar.continuity",form)
    if rule := local_rule(item):
        return rule
    if correction := agreement_repair(item):
        return Decision("grammar.repair",correction)
    if re.search("改错|纠错|改正|纠正|corrig|correct|fix ",q,re.I):
        return Decision("correction",instruction="Give the corrected French clause first. Preserve subject, meaning and tense unless the source makes them impossible. Identify the precise changed span. Avoid unrelated expansions.")
    if re.search("为什么|为何|区别|why|explain|pourquoi|différence|语法",q,re.I):
        return Decision("explanation",instruction="Identify the governing word and the local condition. Distinguish spelling, sound and gender. Explain the actual contrast. Do not claim a general rule from one example.")
    if item.turns:
        return Decision("continuation",instruction="Apply only the requested change to the most recent compatible task. If the referent is ambiguous, ask one focused clarification.")
    return Decision("general")


def validate_answer(item, text):
    """Reject unverifiable claims even in short, otherwise fluent answers."""
    checks.attribution(text)
    if item.kind not in ("chat","homework") or item.style=="guided":
        return
    correction_review.audit(item, text)
    if not item.context and re.search(
        r"(?:your|you scored|you made) (?:score (?:is|was) |last score was )?\d+ (?:points?|mistakes?)|"
        r"你(?:上次|昨天|最近|的)?(?:考试|练习|听写)?(?:得了|得分是|错了)\d+|"
        r"(?:on|see|from) page \d+ (?:of|in)|(?:官方答案是|原文出自第\d+页)",text,re.I):
        raise checks.Rejected("No verified session, source or official score.")


def agreement_repair(item):
    """Repair only a unique, checkable local change. Never log it as mastery."""
    if item.kind not in {"chat","homework"} or item.context or item.strict or item.style=="guided":
        return
    match=re.fullmatch(
        r"(?:please |请|帮我|这句话怎么)?(?:纠错|改错|改正|纠正|改|correct|fix|corrige[rz]?)"
        r"(?:法语|句子| (?:this |the |my )?(?:french )?(?:sentence|phrase)| (?:cette|la) phrase| my french)?[ :：]+"
        r"([A-Za-zÀ-ÿŒœ][A-Za-zÀ-ÿŒœ ’'-]{3,160})[.!。]?",item.prompt.strip(),re.I)
    if not match:
        return
    line=match[1].strip()+"."
    if candidate:=past_repair(line):
        try:
            if checks.example(candidate)==candidate:
                return candidate+"\n"+("一种说法，把过去的动作看作已完成。","One possible reading treats the past action as completed.","Une possibilité pour une action passée achevée.")[language_index(item)]
        except checks.Rejected:
            return
    if re.search(r"\b(?:hier|demain|autrefois|depuis|quand|si|mais|car|dont|où|qu[e'i]|please|sentence)\b",line,re.I):
        return
    candidate=None
    counted = re.search(r"\b(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|plusieurs) ("+fr.WORD+r")\.$",line)
    if counted and (plural:=fr.plural_form(counted[1])) and plural!=counted[1]:
        candidate=line[:counted.start(1)]+plural+"."
    subject=re.match(r"(je|tu|il|elle|on|nous|vous|ils|elles) ([a-zà-ÿœ]+)\b",line,re.I)
    if subject and not candidate:
        word=subject[2].lower()
        roots={tag[1:].split("/")[0] for tag in fr.morphology(word) if "/:V" in tag and ":Ip" in tag}
        if len(roots)==1:
            table=fr.forms(roots.pop())
            if table and word in table:
                head=fr.phrase(subject[1],table[fr.PERSON[subject[1].lower()]])
                replacement=head+line[subject.end():]
                if replacement!=line:
                    candidate=replacement
    if not candidate:
        with fr._lock:
            errors,misspellings=fr.checker().getParagraphErrors(line)
        if misspellings or len(errors)!=1:
            return
        error=next(iter(errors))
        options=error["aSuggestions"]
        if len(options)!=1 or not re.search("_conj_|_ppas_|_accord_|_élisions_",error["sRuleId"]):
            return
        candidate=line[:error["nStart"]]+options[0]+line[error["nEnd"]:]
    try:
        verified=checks.example(candidate)
    except checks.Rejected:
        return
    if verified==line:
        return
    idx=language_index(item)
    before=line.rstrip(".").split()
    after=verified.rstrip(".").split()
    while before and after and before[0]==after[0]:
        before.pop(0)
        after.pop(0)
    while before and after and before[-1]==after[-1]:
        before.pop()
        after.pop()
    if not before or not after:
        return
    label=("改动","Change","Modification")[idx]
    return verified+"\n"+label+" · "+" ".join(before)+" → "+" ".join(after)


def local_rule(item):
    """Retrieve a rule only with a compatible construction, not a keyword alone."""
    if item.context or len(item.prompt)>260 or re.search(r"几个|例句|examples?|比较|compare|differences?|区别|comment dire|怎么说|instead of doing",item.prompt,re.I):
        return
    q=item.prompt.casefold().replace("’","'").strip(" ?.!。！？")
    option=re.fullmatch(r"(?:do (?:we|i) (?:write|say|use) |is it |should i (?:write|say|use) )?"
                        r"(le or la|la or le|le ou la|la ou le|un or une|une or un|un ou une|une ou un|quel article (?:défini|indéfini)) "
                        r"(?:(?:for|before|devant|pour) )?("+fr.WORD+r")(?: au singulier)?",q)
    if option and (info:=fr.noun(option[2])):
        idx=language_index(item)
        if option[1].startswith("un") or "indéfini" in option[1]:
            head=("un " if info[0]=="m" else "une ")+option[2]
            return Decision("grammar.article",head+" · "+fr.GENDERS[info[0]][idx]+"\nGrammalecte")
        return Decision("grammar.article",fr.noun_note(option[2],idx))
    if re.search(r"correct|正确|对吗|为什么|pourquoi|why|解释|explain|corrige",q) and not re.search(r"例句|翻译|pronounc|发音|translate",q):
        targets=re.findall(r"(?<![a-zà-ÿ])à (le|la) ("+fr.WORD+r")",q)
        if len(targets)==1:
            article,word=targets[0]
            info=fr.noun(word)
            if info and info[0]==("m" if article=="le" else "f"):
                if info[1].startswith("l’"):
                    reason=("元音或哑音 h 前，定冠词省音为 l’。","Before a vowel or silent h, le and la become l’.","Devant une voyelle ou un h muet, le et la deviennent l’.")
                    return Decision("grammar.article","à "+info[1]+"\n"+reason[language_index(item)])
                # Why-questions need the complete card as an anchor for follow-up edits.
                if article=="le" and re.search("correct|正确|对吗|corrige",q):
                    return Decision("grammar.article",f"à + le → au · au {word}")
    if not re.search(r"为什么|为何|解释|阴性|阳性|怎么用|why|explain|pourquoi|explique",q):
        return
    if re.search(r"translate|翻译|改成|考我|quiz|conjug|变位|pronunciation|发音",q):
        return
    if re.search(r"\bil est (?:[a-zà-ÿ-]+|[0-9]+) heures?\b",q) and re.search("est|单数",q.replace("il est ","")):
        return Decision("grammar.time",(
            "报时用无人称主语 il，être 和 il 一致，用第三人称单数 est。heures 是复数，不是主语。\nIl est deux heures.",
            "To tell the time, the impersonal subject il takes singular est. The plural heures is not the subject.\nIl est deux heures.",
            "Pour donner l’heure, le sujet impersonnel il impose le singulier est. Heures n’est pas le sujet.\nIl est deux heures."
        )[language_index(item)])
    from grammar_library import CARDS
    negative=re.search(r"\b(?:ne |n')([a-zà-ÿœ]+) pas (?:de |d')([a-zà-ÿœ]+)",q)
    if negative and fr.noun(negative[2]):
        roots={t[1:].split("/")[0] for t in fr.morphology(negative[1]) if "/:V" in t}
        if roots.intersection({"avoir","acheter","prendre","posséder","chercher","manger","boire","vouloir","lire"}):
            key="mass" if roots.intersection({"manger","boire"}) else "negation"
            return Decision("grammar."+key,CARDS[key].render(item.response_language()))
    adjacent=re.findall(r"(?<![a-zà-ÿ])(ma|ta|sa|mon|ton|son) ("+fr.WORD+r") ("+fr.WORD+r")",q)
    descriptions=[]
    for det,adj,word in adjacent:
        if not any(":A:" in tag and (":f:" in tag or ":e:" in tag) for tag in fr.morphology(adj)):
            continue
        if not (info:=fr.noun(word)) or info[0]!="f":
            continue
        pair={"ma":0,"mon":0,"ta":1,"ton":1,"sa":2,"son":2}
        resolved=(("mon","ton","son") if fr.elides(adj) else ("ma","ta","sa"))[pair[det]]
        descriptions.append(f"{resolved} {adj} {word}")
    if descriptions and len(descriptions)==len(adjacent):
        reason=("名词仍是阴性。物主限定词看紧接着的形容词。元音或哑音 h 前用 mon、ton、son，辅音或嘘音 h 前用 ma、ta、sa。",
                "The noun stays feminine. The next word is the adjective. Use mon, ton or son before a vowel sound or silent h, and ma, ta or sa before a consonant or aspirated h.",
                "Le nom reste féminin. Devant l’adjectif commençant par une voyelle ou un h muet, on emploie mon, ton ou son. Devant une consonne ou un h aspiré, on garde ma, ta ou sa.")
        return Decision("grammar.possessive"," / ".join(dict.fromkeys(descriptions))+"\n"+reason[language_index(item)])
    if re.search(r"\b(?:ma|ta|sa|mon|ton|son) [a-zà-ÿœ]+",q):
        match=re.findall(r"\b(?:ma|ta|sa|mon|ton|son) ([a-zà-ÿœ]+)",q)
        if len(set(match))==1 and not re.search(r"(?:为什么|为何).{0,35}(?:用|是) *(?:est|a|ont|sont)\b",q) and (info:=fr.noun(match[0])) and info[0]=='f' and fr.elides(match[0]):
            return Decision("grammar.possessive",fr.explain_rule(q,language_index(item)) or CARDS["possessive"].render(item.response_language()))


def transform(item):
    """Handle explicit single-step edits to one attested clause, with no stale fallback."""
    if not item.turns or item.context:
        return
    frame = verb_context.anchor(item.turns[-1])
    if not frame or not frame.subject:
        return
    subject, root, tense, tail = frame.subject, frame.lemma, frame.tense, frame.complement
    word = fr.forms(root,tense)[fr.PERSON[subject]]
    q = item.prompt.strip(" .!?。？！").casefold()
    q=re.sub(r"^(?:please |can you |could you )","",q)
    if re.fullmatch(r"(?:what is its infinitive(?: in french)?|quel est l['’]infinitif de ce verbe|这个动词的原形是什么)",q):
        return root+" · Grammalecte"
    if re.fullmatch(r"(?:which|what)(?: is)? (?:the )?infinitive(?: is (?:this|that|it) from)?|(?:动词)?原形(?:呢|是什么)?|quel est l['’]infinitif",q):
        return root+" · Grammalecte"
    if re.fullmatch(r"(?:now )?(?:ask it as a question|make (?:it|this) (?:a |a yes/no )?question(?: with est-ce que)?|turn it into a question)|改成疑问句|变成疑问句|提问[，, ]*用 est-ce que",q):
        prefix="Est-ce qu’" if subject in ("il","elle","on","ils","elles") else "Est-ce que "
        result=prefix+fr.phrase(subject,word)+tail+" ?"
    elif re.fullmatch(r"(?:use the negative(?: instead)?|make (?:it|that|this) negative|(?:再|现在)?(?:把它)?(?:变为|变成|改成|改为)否定句)",q):
        if root in {"avoir","être"} or re.search(r"\b(?:un|une|des|du|déjà|toujours|encore|quelque|quelqu’un|de la|de l’)\b",tail):
            return
        negated=("n’" if fr.elides(word) else "ne ")+word+" pas"
        result=subject.capitalize()+" "+negated+tail+"."
    else:
        if not tail or root in {"être","avoir","devenir","rester","sembler"}:
            return
        who=re.fullmatch(r"(?:now with |and for |and if the subject is |et pour |换成|把主语换成|now replace the subject with |use |now with the subject )\s*(je|tu|il|elle|on|nous|vous|ils|elles)(?: instead|, please)?",q)
        if not who:
            return
        result=fr.phrase(who[1].capitalize(),fr.forms(root,tense)[fr.PERSON[who[1]]])+tail+"."
    try:
        if checks.example(result)==result:
            return result
    except checks.Rejected:
        return


def past_repair(line):
    """Return one possible completed reading, only for an unambiguous avoir verb."""
    clause=fr.simple_clause(line)
    if not clause:
        return
    subject,root,tense,tail=clause
    if tense!=":Ip" or not tail.endswith(" hier") or root in {"être","avoir","devoir","pouvoir","vouloir","savoir"}:
        return
    tags=[tag for tag in fr.morphology(root) if "/:V" in tag and ":Y" in tag]
    if not tags or not all("__a:Y" in tag for tag in tags):
        return
    part=fr.conj.getConj(root,":Q",":m:s")
    if not part:
        return
    return fr.phrase(subject.capitalize(),fr.forms("avoir")[fr.PERSON[subject]])+" "+part+tail+"."
