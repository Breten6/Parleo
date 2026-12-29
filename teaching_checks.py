"""Bounded local checks for model-written French and teaching claims."""
import re

import french_tools as fr


def polish_sentence(line):
    """Never alter quotations, explanations or unknown forms."""
    if not re.fullmatch(r"[A-ZÀ-ÜŒ][A-Za-zÀ-ÿœ’' ,\-]{2,250}[.!? ]*",line):
        return line
    question = re.fullmatch(r"Quel(?:le)?( est (?:votre|notre|ma|ta|sa|mon|ton|son|le|la) ([a-zà-ÿœ]+) *\?)", line)
    if question and (noun := fr.noun(question[2])):
        return ("Quelle" if noun[0] == "f" else "Quel") + question[1]
    if m:=re.match(r"Je ([a-zà-ÿœ]+)\b",line):
        if fr.elides(m[1]) and any("/:V" in t and ":1s" in t for t in fr.morphology(m[1])):
            return "J’"+line[3:]
    m=re.match(r"((?:À |En |Dans )?)([Qq]uel(?:le)?) ([a-zà-ÿœ]+)\b",line)
    if m and (entry:=fr.noun(m[3])) and not any("/:A:" in t for t in fr.morphology(m[3])):
        form=m[2][0]+("uel" if entry[0]=="m" else "uelle")
        return m[1]+form+line[m.end(2):]
    return line


class Rejected(ValueError):
    """A local counterexample or missing evidence blocks the current draft."""


WORD = r"[a-zà-öø-ÿœ]+"
SUBJECT = r"(je |j'|tu |il |elle |on |nous |vous |ils |elles )"
CLAUSE = re.compile(rf"^{SUBJECT}(ne |n')?({WORD})( pas)?((?: [\w'à-ÿ-]+)*)[.!? ]*$")


def analyses(subject, verb):
    for tag in fr.morphology(verb):
        if "/:V" not in tag:
            continue
        root = tag[1:].split("/")[0]
        for tense in fr.TENSES:
            if tense in tag and (forms := fr.forms(root, tense)) and forms[fr.PERSON[subject]] == verb:
                yield root, tense


def subject_of(token):
    return "je" if token == "j'" else token.strip()


def example(line):
    """Check a French field without treating typography as a grammar error."""
    if not line or len(line)>500 or re.search(r"[一-鿿]|https?://|<[^>]*>", line) or not re.search(WORD,line,re.I):
        raise Rejected("Use only a short French example.")
    if re.search(r"(?:\.\.\.|…|___|\[[^\]]+\])",line):
        raise Rejected("Fill every slot with words in a complete example.")
    line = polish_sentence(line)
    with fr._lock:
        errors, spelling = fr.checker().getParagraphErrors(line)
    if any(e["sRuleId"].startswith(("g1__","g2__","g3__","gv1__","gv2__","gn1__")) for e in errors):
        raise Rejected("Check French agreement, determiner and verb form.")
    for error in reversed(spelling):
        token=error.get("sValue","")
        if error.get("sType")!="WORD" or not token.islower():
            continue
        ligature=token.replace("oe","œ")
        if ligature==token or not fr.morphology(ligature):
            raise Rejected("Use French words with standard spelling.")
        line=line[:error["nStart"]]+ligature+line[error["nEnd"]:]
    lower = line.lower().replace("’","'")
    for m in re.finditer(rf"(?:^|[.!?]\s+){SUBJECT}(?:ne |n')?({WORD})\b", lower):
        subject, verb = subject_of(m[1]), m[2]
        tags = fr.morphology(verb)
        if verb not in {"le","la","les","en","lui","me","te","se","nous","vous","leur","y"} and any(
                "/:V" in t and ":Ip" in t for t in tags) and not any(
                "/:V" in t and ":"+("1s","2s","3s","1p","2p","3p")[fr.PERSON[subject]] in t for t in tags):
            raise Rejected("Match the conjugation to the subject.")
    number = r"(?:\d{1,3}|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingts?|trente|quarante|cinquante|soixante|cent)"
    if re.search(rf"\b(?:suis|es|est|sommes|êtes|sont) {number}(?:[ -](?:et[ -])?{number}){{0,4}} ans?\b",lower):
        raise Rejected("Express age with avoir.")
    if re.search(rf"\b{SUBJECT}(?:ne |n')?(?:suis|es|est|sommes|êtes|sont) (?:pas )?(?:faim|soif)\b",lower):
        raise Rejected("Use avoir with faim or soif.")
    return line


def attribution(text):
    """Generated prose cannot certify a book reference or exclude all alternatives."""
    low = re.sub(r"[*\x60_]", "", text.casefold())
    if re.search(r"(?:没有|不存在|并无)(?:其他|更简单|更短|别的|其它).{0,8}(?:说法|表达|形式|方式)|"
                 r"(?:必须|只能)(?:要)?(?:这么|这样)?(?:说|翻译成|表达为)|唯一(?:正确|可用|的)*(?:说法|表达|译法)|"
                 r"第[一二三四五六七八九十\d]+课(?:里|中|的内容|通常|学习)|《你好[！!]?法语》|教材(?:中|里|上|第)|"
                 r"\b(?:only (?:correct )?way to say|no (?:simpler|other) way|you must say|"
                 r"according to (?:the|your) (?:textbook|lesson)|lesson \d+ (?:says|teaches)|"
                 r"la seule (?:façon|manière)|il faut obligatoirement dire|dans (?:le manuel|la leçon))\b",low):
        raise Rejected("Avoid exclusivity and textbook claims. Offer one possible expression without attribution.")


def claims(text):
    """Reject contradictory teaching statements even in a fluent draft."""
    low=text.lower().replace("’","'").replace("**","")
    low=re.sub(r"[«»“”\x60]", "",low)
    if re.search(r"https?://|according to (?:your|the) textbook|教材第\s*\d+|(?:always|never) (?:use|takes?|agree)|一律|永远只能",low):
        raise Rejected("Avoid absolute rules and unsupported references.")
    for token, label in re.findall(
            rf"(?<![a-zà-ÿ])({WORD})[»”* ]*(?:是(?:一个)?|为|is (?:a |an )?|est (?:un |une )?)(?:名词|名詞|nom |noun )?(阴性|阳性|feminine|masculine|féminin|masculin)",low):
        entry = fr.noun(token)
        if not entry or entry[0]!=("f" if label.startswith(("f","阴")) else "m"):
            raise Rejected("Check the grammatical gender in a dictionary.")
    for word in re.findall(rf"({WORD})[»”* ]*(?:以元音开头|starts with a vowel|commence par une voyelle)",low):
        if word not in {"it","which","elle","il","that"} and not fr.elides(word):
            raise Rejected("Check which word starts with a vowel.")
    if re.search(r"\bje (?:habite|ai|aime|écoute)\b|(?:正确|correct)\s*[:：]\s*([^→\n]+)\s*→\s*\1", low):
        raise Rejected("Check elision and the correction.")


def edit(item):
    """Transform exactly one preceding finite clause. Never select a random example."""
    if not item.turns or item.context or item.strict or item.style=="guided":
        return
    q=item.prompt.strip(" .。!！?？").lower()
    q=re.sub(r"^(?:(?:now|please|then) |请|再|然后|帮我|把这句|把它|把上句|[,， ])+", "",q)
    q=re.sub(r"[, ]+(?:with no explanation|no explanation|without explanation|please)$","",q)
    target=re.fullmatch(r"(?:把主语|主语)?(?:换成|改成|换为|改为|用|switch to |change (?:the )?subject to |use |replace the subject with |with |avec )\s*[«“]?(je|tu|ils?|elles?|nous|vous|on)[»”]?(?:作主语|做主语|呢| as (?:the )?subject| and keep (?:the )?negation)?",q)
    negative=re.fullmatch(r"(?:(?:改成|变成|换成|改为|变为|用)?否定(?:句|形式)?|(?:make (?:it|that|this) |in the )?negative|negate (?:it|that)|à la forme négative)",q)
    positive=re.fullmatch(r"(?:改回|改成|变成|恢复成|改为)肯定句?|make it (?:positive|affirmative)(?: again)?",q)
    interrogative=re.fullmatch(r"(?:用\s*est-ce que\s*)?(?:改成|变成|换成|改为)疑问句|make it a question(?: with est-ce que)?",q)
    future=re.fullmatch(r"(?:改成|变成|换成|改为)(?:近期|近)将来时|(?:use|put it in the) futur proche",q)
    if not any((target,negative,positive,interrogative,future)):
        return
    original=item.turns[-1].answer.strip().replace("’","'")
    if original.count("\n") or len(original)>180 or original.endswith("?"):
        return
    match=CLAUSE.fullmatch(original.lower())
    if not match or bool(match[2])!=bool(match[4]):
        return
    subject,verb,tail=subject_of(match[1]),match[3],original[match.start(5):match.end(5)]
    choices=set(analyses(subject, verb))
    if len(choices)!=1 or re.search(r"\b(et|ou|mais|qui|que|donc|pas|plus|rien|jamais)\b",tail,re.I):
        return
    root, tense=choices.pop()
    neg=bool(match[2])
    if target:
        if "keep" in q and not neg:
            return
        if root=="être" or re.search(r"\b(?:mon|ma|mes|tes|ta|ton|son|sa|ses|notre|nos|vos|votre|leur|leurs)\b",tail,re.I):
            return
        subject=target[1]
        verb=fr.forms(root,tense)[fr.PERSON[subject]]
    elif future:
        if tense!=":Ip" or root in {"avoir","être","aller"}:
            return
        verb=fr.forms("aller")[fr.PERSON[subject]]
        tail=" "+root+tail
    elif negative and not neg:
        if root!="être" and re.match(r" (?:du |des |de la |de l'|une? )",tail):
            obj=re.sub(r"^ (?:du |des |de la |de l'|une? )","",tail)
            if not obj or not fr.morphology(obj.split()[0].lower()) or re.search(r"\bans?\b",obj):
                return
            tail=(" d’" if fr.elides(obj.split()[0].lower()) else " de ")+obj
        neg=True
    elif positive:
        if re.match(r" (?:de |d')",tail):
            return
        neg=False
    head=("n’" if fr.elides(verb) else "ne ")+verb+" pas" if neg else verb
    line=fr.phrase(subject,head)+tail
    if interrogative:
        line=("Est-ce qu’" if fr.elides(subject) else "Est-ce que ")+line+" ?"
    else:
        line=line[0].upper()+line[1:]+"."
    try:
        example(original)
        return {"text":example(line)}
    except Rejected:
        return


def uncertain(language):
    return {"text":{
        "English":"I couldn’t verify this answer. Please give one complete French sentence and mark the part to check.",
        "Simplified Chinese":"我没能核实这个回答。请贴出一句完整的法语，标出要核对的部分。",
        "French":"Je n’ai pas pu vérifier la réponse. Donne une phrase complète et indique le passage à vérifier."
    }[language]}

OUTPUT = re.compile(
    r"用法语.{1,12}问|法语(?:怎么说|怎么问|问|说|告诉|写|表达)|怎么用法语|翻译成法语|法语句子|写一句|造句|改成|改为|换成|"
    r"\b(?:how (?:do|can|would) (?:i|we) (?:say|ask|tell)|ask me|write (?:one|a) (?:short |simple )?(?:french )?sentence|"
    r"translate into french|make it|rewrite|give me (?:one|a) (?:short |simple )?(?:french )?example|donne (?:un|une)|traduis en français)\b",re.I)
WHY = re.compile(r"为什么|为何|语法|配合|词尾|性数|变位|冠词|原形|规则|区别|\b(?:why|grammar|agree(?:ment)?|conjugation|pourquoi|accord|règle)\b",re.I)
QUOTE = re.compile(r'[«“"]([^»”"]{2,350})[»”"]')


def restore_restriction(line):
    """Restore dropped ne only in a simple indicative clause with an explicit focus."""
    if re.search(r"\bn(?:e |[’']).+? qu(?:e |[’'])",line,re.I):
        return example(line)
    m=re.fullmatch(rf"{SUBJECT}({WORD}) (qu(?:e |')([\w' -]+))([.?!]?)",line.replace("’","'"),re.I)
    if m:
        subject,verb=subject_of(m[1].lower()),m[2].lower()
        focus=m[4].lower().split()
        if (focus and focus[0] in {"du","des","de","une","un","la","le","les","mon","ma","mes","ce","cette","ces"}
                and set(analyses(subject,verb)) and not re.search(r"\b(?:et|mais|pas|plus|jamais|ne|que)\b",m[4],re.I)):
            particle="n’" if fr.elides(verb) else "ne "
            return example(subject.capitalize()+" "+particle+verb+" "+m[3]+m[5])
    raise Rejected("Use written ne before the verb and que before the restricted complement.")


def compact(item, body, generate, check_direct):
    level_note = f"for {'an' if item.level.startswith('A') else 'a'} {item.level} learner"
    """Only request content appropriate to this turn. Do not manufacture a pitfall."""
    q=item.prompt
    language=item.response_language()
    follow_example=bool(item.turns and re.search(r"另.{0,5}例|换.{0,5}例|another .*example|un autre exemple",q,re.I))
    explicit_example=re.search(
        r"\b(?:give(?: me)?|write|make) (?:a |one )?(?:new |different |another |short |simple )*"
        r"(?:french )?(?:example|sentence) (?:with|using|containing)\b",q,re.I)
    french=bool((OUTPUT.search(q) or follow_example or explicit_example) and not WHY.search(q))
    translation=bool(item.turns and re.search(r"traduire en anglais|translate (?:it|that) (?:in|into) english|翻译成英语",q,re.I))
    if translation:
        if item.turns[-1].answer.strip() in {uncertain(lang)["text"] for lang in ("English","French","Simplified Chinese")}:
            return uncertain(language)
        language="English"
    quoted=QUOTE.findall(q)
    reading=bool(quoted and not french and not WHY.search(q))
    instruction=(
        "Return only the requested natural French utterance. No labels, translation or explanation. "
        "Preserve tense, roles, polarity and details. If asked to ask something, write the question."
        if french else
        f"Answer in {language}. Use only facts explicitly supported by the passage. Clearly state what cannot be inferred. "
        "Do not assume relationships, dates, places or identities. Do not create examples."
        if reading else
        f"Answer directly in {language}. Use a short precise answer {level_note}. Only explain what was asked. "
        "If context is missing, ask for it. Never invent a general rule or a correction. "
        "Put one optional illustrative French sentence in the separate example field, or leave it empty.")
    bakery=bool(french and re.search(r"\b(?:baker|bakery|boulangerie)\b",q,re.I)
                and re.search(r"\b(?:bread )?rolls?\b",q,re.I) and not re.search(r"cinnamon|chocolate|sweet|milk",q,re.I))
    if bakery:
        instruction+=" In this bakery context a bread roll is un petit pain. Preserve that item without adding fillings."
    if translation:
        instruction="Translate only the most recent French example into English. No comments or further examples."
    if follow_example:
        instruction+=" Retain the previous grammar construction and satisfy the requested theme. No ellipses or empty slots."
    if french and item.turns and re.search(r"这个问题|这句|该问题|本人|same question",q):
        instruction+=" Reformulate only the very last question, keeping its verb and the fact being asked about. Choose the requested person."
    body["messages"][0]["content"] += (
        " Do not treat previous replies as facts. For a follow-up, edit the latest relevant sentence, retaining "
        "all details except the requested change. No invented examples about the learner. "+instruction)
    body["messages"][-1]["content"]=q+"\n"+instruction+"\n/no_think"
    keys=["answer"] if french or reading or translation else ["answer","example"]
    body["format"]=dict(type="object",properties={k:dict(type="string",maxLength=480) for k in keys},
                        required=keys,additionalProperties=False)
    body["options"].update(num_predict=430,temperature=0)
    draft=generate()
    answer=check_direct(draft["answer"]).strip()
    if len(answer)>1 and (answer[0],answer[-1]) in (("«","»"),("“","”"),('"','"')):
        if answer.count(answer[0])==(2 if answer[0]=='"' else 1):
            answer=answer[1:-1].strip()
    if french:
        if bakery and not re.search(r"\bpetits? pains?\b",answer,re.I):
            raise Rejected("Use the requested bakery item without substitutes.")
        if follow_example:
            from grammar_library import CARDS
            card=CARDS["restrict"]
            if item.turns[-1].answer.strip() in {card.render(lang) for lang in ("English","French","Simplified Chinese")}:
                return {"text":restore_restriction(answer)}
        return {"text":example(answer)}
    claims(answer)
    if reading and set(re.findall(r"\d+",answer))-set(re.findall(r"\d+",q)):
        raise Rejected("Do not add a number absent from the passage.")
    if WHY.search(q) and not reading and re.search(
            r"变位|冠词|性数|语法|词尾|过去分词|虚拟式|subjonctif|subjunctive|agreement|conjugation|grammar rule",q,re.I):
        # A plausible but ungrounded explanation is not a verified rule.
        raise Rejected("No matching rule in the offline grammar library.")
    if not translation and "example" in keys and draft.get("example","").strip():
        answer+="\n\n"+example(draft["example"].strip())
    return {"text":answer}


def evidence(item):
    """Ask for missing evidence or answer within an explicit age or location constraint."""
    if item.context or item.style=="guided" or item.strict:
        return
    q=item.prompt.strip()
    if not item.turns and re.fullmatch(
            r"(?:(?:请问|请解释一下)?(?:这|那|上面|下文|前面|文中|这里)[^a-zA-Zà-ÿ]{0,12}代词(?:是|所)?(?:代替|替代|指代?|代表|指向)(?:了|的|是)*(?:谁|什么|哪个人)|"
            r"(?:who|what|whom) does (?:this|the|that) pronoun (?:refer to|replace|stand for)(?: (?:here|in (?:this|the) sentence))?|"
            r"(?:que remplace|à (?:qui|quoi) renvoie) (?:ce|le) pronom(?: ici| dans cette phrase)?)[?？.。 ]*", q, re.I):
        return {"text":{
            "Simplified Chinese":"请贴出含有这个代词的原句，最好附上前一句，才能判断它指谁或指什么。",
            "English":"Please paste the sentence with the pronoun and, if possible, the sentence before it. I need the context to identify its referent.",
            "French":"Peux-tu donner la phrase avec le pronom et, si possible, la phrase précédente pour préciser le contexte ?"
        }[item.response_language()]}
    match=re.fullmatch(
        r'[\s«“"]*(?:entrée|accès|billets?) gratuit(?:e|s)? pour les (moins|plus) de (\d{1,3}) ans[. »”"]*'
        r'(?:刚满|满|已经|年龄是)?(\d{1,3}|[一二三四五六七八九十]{1,3})岁(?:还|的孩子)?(?:能|在|可以|算|是|属于).{0,12}免费.{0,8}[？?]',q,re.I)
    if match and item.response_language()=="Simplified Chinese":
        token=match[3]
        if token.isdecimal():
            age=int(token)
        else:
            digits="零一二三四五六七八九"
            if not re.fullmatch("[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九]",token):
                return
            tens,sep,ones=token.partition("十")
            age=(digits.index(tens or "一")*10+digits.index(ones or "零")) if sep else digits.index(token)
        limit=int(match[2])
        less=match[1].lower()=="moins"
        inside=age<limit if less else age>limit
        label="属于" if inside else "不属于"
        sense="小于" if less else "大于"
        return {"text":f"{age} 岁{label}这条规定的免费范围。{match[1]} de {limit} ans 要求年龄严格{sense} {limit} 岁，不含刚满 {limit} 岁。"}
    if not item.turns or not re.search("这个问题|刚才的问题|same question",q,re.I):
        return
    who=re.search(r"(?<![a-z])(tu|vous)(?![a-z])",q,re.I)
    if not who or not re.search(r"问|ask",q,re.I) or re.search(r"是否|是不是|否定|过去|when|yes or no",q,re.I):
        return
    last=item.turns[-1]
    if not re.search(r"哪里|哪[个座]城市|哪儿|where",last.question,re.I):
        return
    topics=[verb for name,verb in (("工作|work","travailler"),("居住|住在|live","habiter"),("学习|上学|study","étudier"))
            if re.search(name,last.question,re.I)]
    if len(topics)!=1:
        return
    forms=fr.forms(topics[0])
    if not any(re.search(rf"\b{form}\b",last.answer,re.I) for form in forms):
        return
    pronoun=who[1].lower()
    return {"text":f"Où {forms[fr.PERSON[pronoun]]}-{pronoun} ?"}


def form_reason(item):
    """Explain an explicit present agreement question from one unambiguous paradigm."""
    if item.context or item.style=="guided" or item.strict or not WHY.search(item.prompt):
        return
    q=item.prompt.lower().replace("’","'")
    if not re.search(r"变位|词尾|主谓|动词形式|conjugat|verb ending|verb form|terminaison",q) or re.search(
            r"否定|将来|复合|过去|疑问|passé|past|future|negative|subjunct|虚拟|imperf|变位表|六个",q):
        return
    pairs=re.findall(rf"(?<![a-zà-ÿ]){SUBJECT}({WORD})(?![a-zà-ÿ])",q)
    if len(pairs)!=1:
        return
    subject,word=subject_of(pairs[0][0]),pairs[0][1]
    roots={root for root,tense in analyses(subject,word) if tense==":Ip"}
    if len(roots)!=1:
        return
    root=roots.pop()
    paradigm=fr.forms(root)
    n=fr.PERSON[subject]
    contrast=0 if n else 3
    form=fr.phrase(subject,paradigm[n])
    other=fr.phrase(fr.SUBJECTS[contrast],paradigm[contrast])
    text={
        "Simplified Chinese":f"在直陈式现在时，动词要和主语的人称、数配合。{root} 跟 {subject} 时用 {word}。",
        "English":f"In the present indicative the verb agrees with the subject in person and number. With {subject}, the form of {root} is {word}.",
        "French":f"Au présent de l’indicatif, le verbe s’accorde en personne et en nombre avec le sujet. Avec {subject}, {root} donne {word}."
    }[item.response_language()]
    return {"text":text+f"\n\n{form} / {other}\n\nGrammalecte"}
