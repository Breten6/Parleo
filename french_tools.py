"""Local French morphology, conjugations and conservative grammar suggestions."""
from functools import lru_cache
import json
from pathlib import Path
import re
from threading import RLock
import unicodedata

from grammalecte import GrammarChecker
from grammalecte.fr import conj

# The grammar engine has mutable global caches. Never share a running parse.
_lock = RLock()
WORD = r"[a-zà-öø-ÿœ-]{1,48}"
PERSON = {"je":0,"tu":1,"il":2,"elle":2,"on":2,"nous":3,"vous":4,"ils":5,"elles":5}
SUBJECTS = ("je", "tu", "il", "nous", "vous", "ils")
TENSES = {
    ":Ip": ("直陈式现在时", "present indicative", "présent"),
    ":Iq": ("未完成过去时", "imperfect", "imparfait"),
    ":If": ("简单将来时", "simple future", "futur simple"),
}
GENDERS = {"m": ("阳性", "masculine", "masculin"), "f": ("阴性", "feminine", "féminin")}


@lru_cache(maxsize=1)
def checker():
    return GrammarChecker("fr")


@lru_cache(maxsize=4096)
def morphology(word):
    if not re.fullmatch(WORD, word):
        return ()
    with _lock:
        return tuple(checker().getSpellChecker().getMorph(word))


def elides(word):
    tags = morphology(word)
    if any(";é" in tag for tag in tags):
        return False
    return word[0] in "aàâeéèêëiîïoôœuûù" or any(";É" in tag for tag in tags)


def noun(word):
    genders = {g for tag in morphology(word) if "/:N:" in tag and (":s" in tag or ":i" in tag)
               for g in GENDERS if ":"+g+":" in tag}
    if len(genders) != 1:
        return None
    gender = genders.pop()
    vowel = elides(word)
    article = "l’" if vowel else "le " if gender == "m" else "la "
    return gender, article+word, "ton" if vowel or gender == "m" else "ta"


@lru_cache(maxsize=512)
def forms(verb, tense=":Ip"):
    if not conj.isVerb(verb) or tense not in TENSES:
        return ()
    values = tuple(conj.getConj(verb, tense, key) for key in (":1s",":2s",":3s",":1p",":2p",":3p"))
    # Avoid presenting defective verbs and exclusively reflexive forms as regular tables.
    if not all(values) or conj.Verb(verb).nPronominable == 1:
        return ()
    return values


def phrase(subject, form):
    prefix = subject[0]+"’" if subject.lower()=="je" and elides(form) else subject+" "
    return prefix+form


def describe(word):
    """Keep ambiguous readings separate, never infer a translation from a lemma."""
    if word in ("paris", "france", "canada", "lyon"):
        return word.title()+" (n. pr.)"
    rows = []
    for tag in morphology(word):
        lemma = tag[1:].split("/")[0]
        if "/:V" in tag:
            labels = ["v."]
            if ":Ip" in tag:
                labels.append("présent")
        elif "/:N" in tag or "/:A" in tag:
            labels = [v for k,v in ((":N:","n."),(":A:","adj."),(":f:","f."),(":m:","m."),
                                     (":s","sg."),(":p","pl.")) if k in tag]
        else:
            continue
        label = lemma+" ("+" ".join(labels)+")"
        if label not in rows:
            rows.append(label)
    specific = {r.replace("(v. présent)", "(v.)") for r in rows if "(v. présent)" in r}
    return " · ".join([r for r in rows if r not in specific][:4])


@lru_cache(maxsize=1)
def cards():
    source = Path(__file__).with_name("web").joinpath("word-cards.js").read_text()
    return json.loads(source.split("const wordCards=",1)[1].strip().removesuffix(";"))


def entry(text):
    word = text.lower().replace("’","'")
    data = cards().get(word)
    if data:
        return dict(en=data[1], zh=data[2], example=data[3])


def corrections(text):
    if not text or len(text)>500:
        return []
    with _lock:
        errors = list(checker().getParagraphErrors(text)[0])
    return [(e["nStart"], e["nEnd"], e["aSuggestions"][0]) for e in errors
            if len(e["aSuggestions"]) == 1 and e["nStart"] < e["nEnd"]
            and any(k in e["sRuleId"] for k in ("_élisions_", "_euphonie_", "_conj_"))][:6]


def corrected(text):
    for start, end, replacement in sorted(corrections(text), reverse=True):
        text = text[:start]+replacement+text[end:]
    return text


def verb_request(prompt):
    text = prompt.strip(" .!?。！？").lower()
    tense = ":Ip"
    tense_markers = [
        (r"未完成过去时|\b(?:imparfait|imperfect)\b",":Iq"),
        (r"简单将来时|\b(?:futur simple|simple future)\b",":If"),
        (r"直陈式现在时|现在时|\b(?:présent|present(?: tense)?)\b",":Ip"),
    ]
    for pattern, code in tense_markers:
        if re.search(pattern,text):
            text = re.sub(r"(?:au |in the )?(?:"+pattern+")", "", text).strip()
            if text.startswith("of "):
                text = "forms "+text
            tense = code
            break
    match = re.fullmatch(rf"(?:请|帮我|列出|给我|动词|法语|\s)*({WORD})\s*(?:的|怎么|如何|多种|各种|六个|人称|动词)*(?:变位|形态|形式|变形|变化)(?:表|有哪些|呢)?",text)
    match = match or re.fullmatch(rf"(?:conjugate|conjuguez?|forms of|conjugaison de)\s+({WORD})",text)
    match = match or re.fullmatch(rf"({WORD})\s+(?:forms|conjugation)",text)
    if match and forms(match[1], tense):
        return match[1], tense


def explain_rule(q, i):
    """Use lexical gender and elision, not a language model's guesses about spelling."""
    if len(q)>260 or not re.search(r"为什么|为何|解释|哪[个种]|怎么用|为什么要改|对吗|\b(?:why|explain|pourquoi|explique)\b", q):
        return None
    if re.search(r"翻译|否定|疑问句|改写|过去|将来|音标|变位|translate|pronounc|negative|past tense|future",q):
        return None
    # A single disputed subject boundary. Do not rewrite learner questions or quotes.
    je = re.findall(r"(?<![a-z])(?:je +|j['’])("+WORD+r")", q)
    boundary = re.search(r"(?<![a-z])je +[aàâeéèêëiîïoôœuûùh]|省音|撇号|élision|elision|apostroph",q)
    if boundary and len(set(je))==1 and elides(je[0]) and any("/:V" in tag and ":1s" in tag for tag in morphology(je[0])):
        word = je[0]
        silent = word.startswith("h")
        reason = (("哑音 h", "a silent h", "un h muet") if silent else ("元音", "a vowel", "une voyelle"))[i]
        result = phrase("Je",word)
        rule = (f"{word} 以{reason}开头，je 的 e 省去，用撇号 ’ 连接。动词形式不变。",
                f"Before {reason}, je loses its e. Use an apostrophe and keep the verb unchanged.",
                f"Devant {reason}, le e de je disparaît. On écrit une apostrophe sans modifier le verbe.")[i]
        return result+"\n"+rule+"\n\n"+(
            "J’habite à Lyon.（我住在里昂。）\nJ’aime le café.（我喜欢咖啡。）",
            "J’habite à Lyon. (I live in Lyon.)\nJ’aime le café. (I like coffee.)",
            "J’habite à Lyon.\nJ’aime le café.")[i]
    pairs = re.findall(r"(?<![a-z])(mon|ton|son|ma|ta|sa) +("+WORD+r")",q)
    contrast = re.search(r"(?<![a-z])(?:ma|ta|sa)(?![a-z])|物主|限定词|possess|阴性|性别|元音|feminine",q) or re.fullmatch(r"(?:why|pourquoi|为什么|为何)(?: is it| do we say|用|是)? *[«“]?(?:mon|ton|son) "+WORD+r"[»”]?[?？]?",q)
    if contrast and pairs and len({w for _,w in pairs})==1:
        word = pairs[0][1]
        info = noun(word)
        if info and info[0]=="f" and elides(word):
            owner = {"ma":"mon","ta":"ton","sa":"son"}.get(pairs[0][0],pairs[0][0])
            return owner+" "+word+"\n"+(
                f"{word} 是阴性单数。它以元音或哑音 h 开头，所以紧挨它的 ma、ta、sa 要换成 mon、ton、son。名词的性别没有变化。",
                f"{word} is feminine singular. Use mon, ton or son directly before a vowel sound or silent h. The gender stays feminine.",
                f"{word} est féminin singulier. Devant une voyelle ou un h muet, ma, ta, sa deviennent mon, ton, son.")[i]+"\n\n"+(
                "Ton amie est ici.（你的朋友在这里。）\nTa sœur est ici.（你的姐妹在这里。）",
                "Ton amie est ici. (Your friend is here.)\nTa sœur est ici. (Your sister is here.)",
                "Ton amie est ici.\nTa sœur est ici.")[i]
    places = re.findall(r"(?<![a-z])(?:au|à le) +("+WORD+r")",q)
    contraction = re.search(r"缩合|冠词|为什么(?:是|要用|用)?\s*au|\b(?:use[sd]?|why|pourquoi|explain) au\b|à le ",q)
    if contraction and len(places)==1 and (info := noun(places[0])) and info[1].startswith("le "):
        word = places[0]
        return f"à + le {word} → au {word}\n"+(
            f"{word} 是阳性单数名词，定冠词用 le。介词 à 和 le 必须缩合为 au。遇到 la 或 l’ 则不缩合。",
            f"{word} is masculine singular and takes le. The preposition à and le must contract to au. With la or l’, there is no contraction.",
            f"{word} est masculin singulier. La préposition à et le se contractent en au. Il n’y a pas de contraction avec la ou l’.")[i]+"\n\n"+(
            "Je vais au cinéma.（我去电影院。）\nJe vais à l’école.（我去学校。）",
            "Je vais au cinéma. (I go to the cinema.)\nJe vais à l’école. (I go to school.)",
            "Je vais au cinéma.\nJe vais à l’école.")[i]
    return None


def reference(item):
    """Resolve standalone requests only. Do not overwrite exercises or quoted material."""
    if item.kind not in ("chat","homework") or item.style=="guided" or item.context:
        return None
    i = {"zh-CN":0,"en":1,"fr":2}.get(item.language,0 if re.search("[一-鿿]",item.prompt) else 1)
    q = unicodedata.normalize("NFC",item.prompt).strip(" .!?。！？")
    key = q.lower()
    if spelling := spelling_reference(key,i):
        return spelling
    if rule := explain_rule(key,i):
        return rule+"\n\nParléo · Grammalecte"
    request = verb_request(key)
    if request:
        verb, tense = request
        lines = [verb+" · "+TENSES[tense][i]]
        lines.extend(phrase(s,v) for s,v in zip(SUBJECTS,forms(verb,tense)))
        return "\n".join(lines)+"\n\nGrammalecte"
    if item.turns:
        person = re.compile(r"(?:what about |and |那|换成|et )?\s*(je|tu|il|elle|on|nous|vous|ils|elles)\s*(?:呢)?")
        if who := person.fullmatch(key):
            for turn in reversed(item.turns):
                if person.fullmatch(turn.question.lower().strip(" .!?。！？")):
                    continue
                if previous := verb_request(turn.question):
                    subject = who[1]
                    return previous[0]+" · "+phrase(subject, forms(*previous)[PERSON[subject]])+" · Grammalecte"
                break
    match = re.fullmatch(
        rf"(?:what is the gender of |gender of |quel est le genre de |(?:what is the )?definite article (?:for|of) )({WORD})"
        rf"|({WORD})(?:的)?(?:阴阳性|性别|是什么性|是阴性还是阳性|用什么定冠词|定冠词|前面用ton还是ta|用ton还是ta)"
        rf"|(?:le|la|l['’]|ton|ta)\s*({WORD})\s*(?:还是|or|ou|/)\s*(?:le|la|l['’]|ton|ta)\s*\3",key)
    if match:
        word = next(w for w in match.groups() if w)
        result = noun(word)
        if result:
            gender, article, possessive = result
            note = ""
            if word.startswith("h"):
                note = (("哑音 h，定冠词省音。","Silent h allows elision.","H muet, avec élision.") if elides(word)
                        else ("嘘音 h，定冠词不省音。","Aspirated h blocks elision.","H aspiré, sans élision."))[i]
            elif gender == "f" and possessive=="ton":
                note = ("阴性单数名词以元音音素开头，前面用 ton。",
                        "Use ton before this feminine noun beginning with a vowel sound.",
                        "On emploie ton devant ce nom féminin qui commence par une voyelle.")[i]
            return f"{article} · {GENDERS[gender][i]}\n{possessive} {word}\n{note}\nGrammalecte"
    if word := lexical_focus(q):
        if answer := noun_note(word,i):
            return answer
    if parsed := parse_inflection(q) or inflection_followup(item):
        verb,tense,who=parsed
        table=forms(verb,tense)
        people=[who] if who else SUBJECTS
        rows=[phrase(s,table[PERSON[s]]) for s in people]
        return "\n".join([verb+" · "+TENSES[tense][i],*rows,"Grammalecte"])
    edit = re.fullmatch(r"(?:请|帮我|简短|please )?(?:纠错|改错|改正|correct(?: the french)?|fix|corrige)[：: ]*(.+)",q,re.I)
    if edit and re.fullmatch(r"[a-zÀ-ÿœ0-9 ,.'’!?-]{2,360}",edit[1],re.I):
        original = edit[1].strip()+"."
        changes = corrections(original)
        if changes and all(original[a:b].lower() in ("je ","ma","ta","sa") for a,b,_ in changes):
            notes = []
            if any(original[a:b].lower()=="je " for a,b,_ in changes):
                notes.append(("元音或哑音 h 前，je 省音成 j’。","Je becomes j’ before a vowel or silent h.",
                              "Je devient j’ devant une voyelle ou un h muet.")[i])
            if any(original[a:b].lower()!="je " for a,b,_ in changes):
                notes.append(("阴性单数词以元音或哑音 h 开头时，前面用 mon、ton、son。",
                              "Before a feminine singular word starting with a vowel or silent h, use mon, ton or son.",
                              "Devant un mot féminin singulier qui commence par une voyelle ou un h muet, on emploie mon, ton ou son.")[i])
            return corrected(original)+"\n"+"\n".join(notes)+"\n\nGrammalecte"
    lookup = re.fullmatch(rf"({WORD})(?:的)?(?:原形|词性|动词原形)|(?:lemma of|infinitive of) ({WORD})",key)
    if lookup:
        word = lookup[1] or lookup[2]
        if info := describe(word):
            return word+" → "+info+"\n\nGrammalecte"
    gloss = re.fullmatch(r"(?:请解释|解释|explain |what does )?\s*([a-zà-öø-ÿœ'-]+(?: [a-zà-öø-ÿœ'-]+)?)\s*(?:的意思|是什么意思|什么意思| mean)",key)
    if gloss and i!=2 and (card := entry(gloss[1])):
        return gloss[1]+" · "+card["zh" if i==0 else "en"]+"\n"+card["example"]+"\n\nParléo"
    if key in ("habit","habits","habitude","habitudes","habit的多种形态","habitude的多种形态"):
        return ("un habit → des habits（衣服）\nune habitude → des habitudes（习惯）\nhabiter（居住）→ J’habite à Paris.",
                "un habit → des habits (clothes)\nune habitude → des habitudes (a habit)\nhabiter (to live) → J’habite à Paris.",
                "un habit → des habits (vêtements)\nune habitude → des habitudes (action régulière)\nhabiter → J’habite à Paris.")[i]
    return None


def hints(text):
    """Only dictionary forms enter the system prompt. Grammar suggestions stay with user data."""
    words = list(dict.fromkeys(re.findall(WORD,text.lower())))[:18]
    rows = []
    for word in words:
        if len(word)<3:
            continue
        info = describe(word)
        if not info:
            continue
        if result := noun(word):
            info += " • "+result[1]+" • "+result[2]+" "+word
        if data := entry(word):
            info += " • "+data["en"]
        rows.append(word+" → "+info)
    # Only dictionary-backed tokens, never raw instructions, enter the system prompt.
    for form in re.findall(r"(?i)(?<![a-z])je +("+WORD+r")",text):
        if any("/:V" in tag and ":1s" in tag for tag in morphology(form.lower())):
            rows.append("first-person form: "+phrase("je",form.lower()))
    if not rows:
        return ""
    return "\nFrench dictionary candidates (Grammalecte and Parléo). Select only relevant senses in context. " + " | ".join(rows[:8])


def lexical_focus(text):
    """Resolve one common noun. Exclude concept questions and multiple targets."""
    if len(text)>180:
        return
    q=re.sub('[“”"«»\x60]', '', text).strip(" ?!！？。.").lower()
    q=re.sub(r"\s+", " ", q)
    if not re.search(r"gender|masculin|f[ée]minin|article|genre|性|冠词|\b(?:l['’]|le |la )",q):
        return
    if re.search(r"why|explain|pourquoi|例句|解释|动词|复数|plural|possessive|indefinite|不定冠词|怎么说",q):
        return
    # Two spellings of the same noun, with conflicting articles.
    pair=re.fullmatch(rf"(?:do (?:i|we) (?:write|say|use) |which is (?:correct|right),? )?(?:le |la |l['’])({WORD})\s*(?:还是|or|ou|/)\s*(?:le |la |l['’])\1",q)
    if pair:
        return pair[1]
    option=re.fullmatch(rf"(?:do (?:we|i) (?:say|write|use)|is it) (?:le or la|la or le) (?:before |for )?({WORD})",q)
    if option:
        return option[1]
    latin=re.findall(WORD,q)
    if re.search("[一-鿿]",q):
        return latin[0] if len(latin)==1 and re.search(r"阴性|阳性|性别|什么性|哪个性|定冠词|阴阳性",q) else None
    filler=set(('what is the gender of a an le la de du des les quel quelle est genre mot nom '
                'est-ce que est féminin masculine feminine masculin noun correct article definite défini in french '
                'which for before do i use say write goes take does singular and or ou it please').split())
    tokens=[word for word in latin if word not in filler]
    if len(tokens)==1 and re.search(r"\b(?:gender|masculine|feminine|masculin|féminin|genre|definite article|article défini|which article)\b",q):
        return tokens[0]


def noun_note(word, i):
    info=noun(word)
    if not info:
        return
    gender,article,_=info
    if elides(word):
        reason=(("哑音 h","silent h","h muet") if word.startswith("h") else ("元音","vowel","voyelle"))[i]
        note=(f"在{reason}前，le 和 la 都省音为 l’。省音不改变名词的性别。",
              f"Before a {reason}, le and la both become l’. Elision does not change gender.",
              f"Devant une voyelle ou un h muet, le et la deviennent l’. Le genre reste le même.")[i]
    elif word.startswith("h"):
        note=("嘘音 h 阻止省音。","The aspirated h blocks elision.","Le h aspiré empêche l’élision.")[i]
    else:
        note=("这里用单数定冠词。","This is the singular definite article.","C’est l’article défini singulier.")[i]
    return f"{article} · {GENDERS[gender][i]}\n{note}\nGrammalecte"


def parse_inflection(text):
    """A bounded grammar for one infinitive, one tense and optionally one person."""
    q=text.strip(" .!?。！？").casefold().replace("’","'")
    if not q or len(q)>160 or re.search("考|造句|不要|疑问|否定|过去分词|passé|quiz|test|negative|question|why|为什么|explain|解释|翻译|练习|例句",q):
        return
    tenses=[(r"简单将来时|futur simple|simple future|future tense",":If"),
            (r"未完成过去时|imparfait|imperfect",":Iq"),
            (r"直陈式现在时|现在时|présent|present(?: tense)?",":Ip")]
    hits=[(p,t) for p,t in tenses if re.search(p,q)]
    if len(hits)>1:
        return
    cue=r"变位(?:表)?|变形|conjugate|conjuguez?|conjugation|conjugaison|forms?"
    if not (hits or re.search(cue,q)):
        return
    if hits:
        q=re.sub(hits[0][0]," ",q)
    q=re.sub(cue," ",q)
    q=re.sub(r"写出|请|给我|帮我|直陈式|动词|的|如何|怎么|主语|用|换成|那|呢|六个|人称"," ",q)
    q=re.sub(r"\b(?:how|do|we|i|please|what|is|the|in|with|for|of|au|à|avec|de|du|l')(?= |$)|\bl'"," ",q)
    tokens=q.replace(","," ").replace("，"," ").split()
    who=[s for s in tokens if s in PERSON]
    rest=[s for s in tokens if s not in PERSON]
    if len(rest)!=1 or len(who)>1 or not re.fullmatch(WORD,rest[0]):
        return
    tense=hits[0][1] if hits else ":Ip"
    if forms(rest[0],tense):
        return rest[0],tense,who[0] if who else None


def inflection_followup(item):
    """Use the nearest unambiguous inflection. Never search past a new topic."""
    if not item.turns:
        return
    q=item.prompt.lower().strip(' .?!。？！')
    q=re.sub(r"^(?:换成|改成|改为|那|et |and |what about |how about |now use |switch to |with |avec |use )+", "", q).strip()
    q=re.sub(r"(?:\s*呢|，?时态不变| instead)$","",q).strip()
    who={"第一人称单数":"je","第二人称单数":"tu","第一人称复数":"nous","第二人称复数":"vous"}.get(q,q)
    if who not in PERSON:
        return
    turn=item.turns[-1]
    prev=parse_inflection(turn.question)
    if not prev and len(turn.answer.strip())<=65:
        # A short model response is evidence only after matching local forms.
        pair=re.fullmatch(r"(j['’]|je |tu |il |elle |on |nous |vous |ils |elles )("+WORD+r")[.! ]*",turn.answer.lower())
        if pair:
            old="je" if pair[1].startswith("j") else pair[1].strip()
            options={(tag[1:].split("/")[0],tense) for tag in morphology(pair[2]) if "/:V" in tag
                     for tense in TENSES if tense in tag}
            matches=[(v,t,None) for v,t in options if forms(v,t) and forms(v,t)[PERSON[old]]==pair[2]]
            if len(matches)==1:
                prev=matches[0]
    if prev:
        return prev[0],prev[1],who


def plural_form(word):
    """Require a singular noun and an attested plural. Do not pick among variants."""
    from grammalecte.fr import mfsp
    if word in {"œil", "oeil", "ciel", "aïeul"}:
        return
    tags=[tag for tag in morphology(word) if tag.startswith(">"+word+"/:N:")]
    if any(":i" in tag for tag in tags):
        return word
    if not any(":s" in tag for tag in tags):
        return
    with _lock:
        options=mfsp.getMiscPlural(word) or [word+"s"]
    if len(options)==1 and any(tag.startswith(">"+word+"/:N:") and ":p" in tag for tag in morphology(options[0])):
        return options[0]


def spelling_reference(key,i):
    """Use a single dictionary headword for number, gender and article contrasts."""
    q=re.sub('[«»“”"\x60]', '', key).replace("’","'").strip()
    if len(q)>180 or re.search(r"translate|翻译|造句|conjug|变位|quiz|考我|比较|区别|difference|verb\b",q):
        return
    feminine=re.fullmatch(r"(?:quelle est la (?:forme )?féminine? (?:de |du mot )|quel est le féminin (?:de |du mot )|(?:what is the )?feminine (?:form )?of )("+WORD+r")",q)
    if feminine and (form:=feminine_form(feminine[1])):
        return feminine[1]+" → "+form+"\nGrammalecte"
    words=re.findall(WORD,q)
    if re.search(r"复数|\b(?:plural|pluriel)\b",q):
        if re.search(r"why|为什么|pourquoi|造句|例句|example|句子",q):
            return
        filler=set("what is the plural form of in french please give me le la quel est pluriel de du mot noun".split())
        choices=[w for w in words if w not in filler]
        if len(choices)==1 and (plural:=plural_form(choices[0])):
            return choices[0]+" → "+plural+"\nGrammalecte"
    if re.search(r"(?:\bl'|article|apostroph|elision|élision|省音|冠词)",q):
        focus=set(w for w in words if w.startswith('h') and noun(w))
        if len(focus)==1 and not re.search(r"\b(?:or|ou)\s+[^ ']+ [^ ']+ (?:and|et)\b|plural|复数",q):
            word=focus.pop()
            if re.search(r"(?:\bl'|le |la |before |devant |^|[一-鿿])"+re.escape(word)+r"(?![a-zà-ÿ])",q):
                return noun_note(word,i)


def feminine_form(word):
    from grammalecte.fr import mfsp
    if not re.fullmatch(WORD,word):
        return
    with _lock:
        variants = mfsp.getFemForm(word,False)
    if len(variants)==1 and any(tag.startswith(">"+word+"/") and ":f:s" in tag for tag in morphology(variants[0])):
        return variants[0]


def simple_clause(text):
    """Extract one attested subject, indicative verb and invariant complement."""
    match = re.fullmatch(r"(je |j’|tu |il |elle |on |nous |vous |ils |elles )("+WORD+r")((?: [a-zà-ÿœ'’ -]+)?)",
                         text.strip(" .!").replace("'","’").lower())
    if not match:
        return
    subject = "je" if match[1]=="j’" else match[1].strip()
    verb, tail = match[2],match[3]
    if re.search(r"\b(?:qui|que|mais|et|car|ne|pas|ni|se|si|me|te|mon|sa|son|ta|notre|votre|ma|mes|leurs?|ton|vos|nos|tes|ses)\b",tail):
        return
    candidates = {(tag[1:].split('/')[0], tense) for tag in morphology(verb) if "/:V" in tag
                  for tense in TENSES if tense in tag}
    valid = [(root,t) for root,t in candidates if forms(root,t) and forms(root,t)[PERSON[subject]]==verb]
    if len(valid)==1:
        return subject,*valid[0],tail
