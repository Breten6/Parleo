"""Reconstruct a single local correction and explain only the verified operation."""
from dataclasses import dataclass
import re
import unicodedata

import french_tools as fr
import inflection_audit
import teaching_checks as checks

WORD = checks.WORD
HEAD = re.compile(rf"^(je |j'|tu |il |elle |on |nous |vous |ils |elles )({WORD})\b", re.I)
POSSESSIVES = (("mon", "ma"), ("ton", "ta"), ("son", "sa"))
QUANTITY = r"(?:[2-9]|\d{2,3}|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|plusieurs|vingt|trente|quarante|cinquante|soixante|cent)"
REQUEST = re.compile(
    r"(?:please |can you |could you |请|帮我|请帮我)?(?:"
    r"(?:correct|fix|check)(?: (?:this|my|the))?(?: french)?(?: sentence| phrase)?(?: and explain(?: why)?)?|"
    r"(?:corrige[rz]?|vérifie[rz]?)(?: (?:cette|la|ma) phrase)?(?: et explique[rz]?)?|"
    r"(?:改错|改正|纠错|纠正|修改|检查)(?:法语|句子|这句话)?(?:并?(?:解释|说明)(?:原因|一下)?)?)", re.I)
QUOTE = r"""[«“"]([^»”"]+)[»”"]"""
QUESTION = re.compile(
    r"(?:why (?:is|isn't|isn’t)|is|should i say|can i say|pourquoi|est-ce que|peut-on dire|"
    r"这句(?:话)?(?:对吗|有什么问题)|为什么(?:不能说|要用|是)?|可以说|(?:请)?(?:改错|纠错|解释)|correct|corrige|fix)?"
    r"[ :：,，?？]*@( (?:or|ou) @)?\s*(?:wrong|incorrect|correct|right|(?:est |est-il |est-elle )?(?:in)?correcte?|"
    r"为什么(?:不对|错了)|对吗|正确吗|可以吗|有问题吗|哪里错了|怎么改|吗)?",re.I)


def clean(text):
    return unicodedata.normalize("NFC",text.strip()).replace("’","'").replace("  "," ")


def extract(prompt):
    """Consume the entire request, including wrappers. Unrelated tasks must fall through."""
    q = clean(prompt).strip(" ?!。？！.")
    if not q or len(q)>260:
        return []
    quotes = re.findall(QUOTE,q)
    if quotes:
        if len(quotes)>2 or not QUESTION.fullmatch(re.sub(QUOTE,"@",q)):
            return []
        return [x.strip(" !?.") for x in quotes]
    if match:=re.fullmatch(r"(?:为什么(?:要用|是|说)?|用)?\s*([a-zà-ÿœ ]+?)\s*(?:而不是|还是|或| or | ou )\s*([a-zà-ÿœ ]+)",q,re.I):
        return [x.strip() for x in match.groups()]
    match=REQUEST.match(q)
    if match and re.match(r"[ :：,，]",q[match.end():]):
        return [q[match.end():].lstrip(" :：,，")]
    if match:=re.fullmatch(r"([a-zà-ÿœ '’-]+?)\s*(?:对吗|为什么不对|怎么改|有问题吗)",q,re.I):
        return [match[1].strip()]
    return []


@dataclass(frozen=True)
class Proof:
    kind: str
    answer: str
    reasons: tuple[str, str, str]

    def render(self, language):
        return self.answer+"\n"+self.reasons[language]


def checked(kind, answer, reasons):
    try:
        line=answer.replace("'","’")+"."
        if checks.example(line)==line:
            return Proof(kind, line, reasons)
    except checks.Rejected:
        return None


def start_sound(word):
    if word.startswith("h"):
        if fr.elides(word):
            return "哑音 h ", "a silent h", "un h muet"
        return "嘘音 h ", "an aspirated h", "un h aspiré"
    if fr.elides(word):
        return "元音", "a vowel sound", "une voyelle"
    return "辅音", "a consonant sound", "une consonne"


def determiner(line, offset):
    m=re.fullmatch(rf"(le |la |l'|une? |[mts](?:a|on) )({WORD})(.*)",line[offset:].lower())
    if not m:
        return
    det,first,rest=m[1].strip(),m[2],m[3]
    word=first
    if rest and any(":A:" in tag for tag in fr.morphology(first)):
        second=rest.split()[0]
        if not any("/:V" in tag and ":3s" in tag for tag in fr.morphology(second)) and fr.noun(second) and any(":A:" in t and (":s" in t or ":i" in t) for t in fr.morphology(first)):
            word=second
    info=fr.noun(word)
    if not info or (word==first and rest and offset):
        return
    if word!=first and not any(":A:" in t and (":"+info[0]+":" in t or ":e:" in t)
                               for t in fr.morphology(first)):
        return
    if word==first and rest and not any(":V" in t and ":3s" in t for t in fr.morphology(rest.split()[0])):
        return
    gender=info[0]
    masculine=gender=="m"
    zh,en,francais=fr.GENDERS[gender]
    sound,phoneme,son=start_sound(first)
    pair=next((p for p in POSSESSIVES if det in p),None)
    if pair:
        form=pair[0] if masculine or fr.elides(first) else pair[1]
        kind="possessive"
        reasons=(
            f"{word} 是{zh}单数名词。所属人不变。紧跟在物主限定词后面的 {first} 以{sound}开头，所以用 {form}。",
            f"{word} is {en} singular. Keep the same owner. The next word, {first}, starts with {phoneme}, so the possessive form here is {form}.",
            f"Le nom « {word} » est {francais} singulier. On garde le même possesseur. Devant « {first} », qui commence par {son}, le possessif est {form}.")
        if masculine:
            reasons=(f"{word} 是阳性单数名词，保持同一个所属人，这里用物主限定词 {form}。",
                     f"{word} is masculine singular. Keep the same owner and use the masculine singular possessive {form}.",
                     f"Le nom « {word} » est masculin singulier. On garde le même possesseur et on emploie le possessif masculin singulier {form}.")
    elif det in ("le","la","l'","un","une"):
        definite=det not in ("un","une")
        form=("le" if masculine else "la") if definite else ("un" if masculine else "une")
        kind="article"
        reasons=(f"{word} 是{zh}单数名词，冠词要与它的性和数一致，这里用 {form}。",
                 f"{word} is {en} singular. The article agrees in gender and number, so use {form}.",
                 f"Le nom « {word} » est {francais} singulier. L’article s’accorde en genre et en nombre, donc on emploie {form}.")
        if definite and fr.elides(first):
            kind="elision"
            reasons=(f"{word} 是{zh}单数名词。{first} 以{sound}开头，定冠词 {form} 省音为 l’。",
                     f"{word} is {en} singular. Before {phoneme} in {first}, the definite article {form} elides to l’.",
                     f"Le nom « {word} » est {francais} singulier. Le mot « {first} » commence par {son}. L’article défini « {form} » s’élide en « l’ ».")
            form="l'"
        elif definite and first.startswith("h"):
            reasons=tuple(a+" "+b for a,b in zip(reasons,(
                f"{first} 以嘘音 h 开头，不省音。", f"The aspirated h in {first} blocks elision.",
                f"Le h aspiré de {first} empêche l’élision.")))
    else:
        return
    if not offset and line[0].isupper():
        form=form.capitalize()
    repl=form if form.endswith("'") else form+" "
    return checked(kind,line[:offset]+repl+line[offset+len(m[1]):],reasons)


def counted(line, offset):
    m=re.fullmatch(rf"({QUANTITY}) ({WORD})",line[offset:].lower())
    if not m or m[1].startswith("0"):
        return
    quantity,word=m.groups()
    lemmas={tag[1:].split("/")[0] for tag in fr.morphology(word) if "/:N:" in tag}
    if not lemmas and word.endswith("s") and not fr.morphology(word):
        lemmas={word[:-1]}
    options={(base,plural) for base in lemmas if (plural:=fr.plural_form(base))
             and word in {base,plural,base+"s"}}
    if len(options)!=1:
        return
    base,plural=options.pop()
    reasons=(f"{quantity} 表示不止一个，名词 {base} 要用复数 {plural}。",
             f"{quantity} indicates more than one, so the noun {base} takes its plural form {plural}.",
             f"« {quantity} » indique plusieurs éléments. Le nom « {base} » se met donc au pluriel, « {plural} ».")
    if plural==base+"x":
        suffix=(("这个词属于少数以 -ou 结尾、复数加 -x 的名词。","This is one of the few nouns ending in -ou that add -x in the plural.",
                 "Ce nom fait partie des rares noms en -ou qui prennent un x au pluriel.")
                if base.endswith("ou") else
                ("这个词的复数在词尾加 -x。","This noun takes a final -x in the plural.","Ce nom prend un x au pluriel."))
        reasons=tuple(a+" "+b for a,b in zip(reasons,suffix))
    if plural==base:
        reasons=(f"{quantity} 后面是复数。名词 {base} 的单复数拼写相同。",
                 f"The noun after {quantity} is plural. {base} has the same spelling in the singular and plural.",
                 f"Après {quantity}, le nom est au pluriel. {base} s’écrit de la même façon au singulier et au pluriel.")
    return checked("number",line[:-len(word)]+plural,reasons)


def age(line, subject, verb, tail):
    m=re.fullmatch(r"(un|1|[2-9]|[1-9]\d{1,2}|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-(?:sept|huit|neuf)|(?:vingt|trente|quarante|cinquante|soixante)(?: et un|-(?:deux|trois|quatre|cinq|six|sept|huit|neuf))?|cent) ans?",tail)
    if not m or verb not in fr.forms("être")+fr.forms("avoir"):
        return
    number=m[1]
    singular=number in {"un","1"}
    form=fr.forms("avoir")[fr.PERSON[subject]]
    head=fr.phrase(subject,form)
    if line[0].isupper():
        head=head.capitalize()
    unit="an" if singular else "ans"
    reasons=(f"表示年龄用 avoir。{subject} 对应 {form}。{number} 后用{'单' if singular else '复'}数 {unit}。",
             f"Use avoir to express age. With {subject}, its form is {form}. After {number}, use the {'singular' if singular else 'plural'} {unit}.",
             f"Pour donner l’âge, on emploie « avoir ». Avec « {subject} », sa forme est « {form} ». Après « {number} », on écrit « {unit} » au {'singulier' if singular else 'pluriel'}.")
    if subject=="je":
        reasons=tuple(a+" "+b for a,b in zip(reasons,("ai 以元音开头，je 省音为 j’。",
            "Before the vowel in ai, je elides to j’.","Devant « ai », qui commence par une voyelle, « je » s’élide en « j’ ».")))
    return checked("age",f"{head} {number} {unit}",reasons)


def present_roots(verb,person):
    tags=fr.morphology(verb)
    # Learners sometimes attach a regular ending to an irregular singular form.
    if not tags and person in (3,4,5):
        suffix=("ons","ez","ent")[person-3]
        if verb.endswith(suffix):
            tags=fr.morphology(verb[:-len(suffix)])
    return {root for tag in tags if "/:V" in tag and ":Ip" in tag
            and (root:=tag[1:].split("/")[0]) and (forms:=fr.forms(root))
            and (verb in forms or verb in (forms[0]+"ez",forms[0]+"ons",forms[0]+"ent"))}


def person_reason(subject,root,form):
    person=fr.PERSON[subject]
    zh=("第一人称单数","第二人称单数","第三人称单数","第一人称复数","第二人称复数","第三人称复数")[person]
    en=("first person singular","second person singular","third person singular",
        "first person plural","second person plural","third person plural")[person]
    ordinal=("première","deuxième","troisième")[person%3]
    number="pluriel" if person>=3 else "singulier"
    return (f"主语 {subject} 要求动词用{zh}形式。{root} 的直陈式现在时对应 {form}。",
            f"The subject {subject} takes the {en} verb form. In the present indicative of {root}, that form is {form}.",
            f"Avec le sujet « {subject} », le verbe se met à la {ordinal} personne du {number}. Pour le verbe « {root} », on écrit « {form} » au présent de l’indicatif.")


def nonpresent(line):
    """Keep the observed tense when the only repair is agreement.

    Do not infer a tense from an adverb or replace an alternative reading.
    Limit confirmations to short complements with known spelling.
    """
    m = inflection_audit.CLAUSE.fullmatch(line.lower())
    if not m:
        return
    subject, verb, tail = checks.subject_of(m[1]), m[2], m[3]
    readings = inflection_audit.readings(verb)
    choices = {(root, tense) for root, tense, _ in readings if tense != ":Sp"}
    if len(choices) != 1:
        return
    root, tense = choices.pop()
    if tense not in (":If", ":Iq", ":K") or any(other != root for other, _, _ in readings):
        return
    if root in ("avoir", "être", "aller", "venir", "devoir", "pouvoir", "vouloir"):
        return
    if tail and not re.fullmatch(r"bien|mal|souvent|vite|ici|tôt|tard|ensemble|parfois|beaucoup|toujours", tail):
        if tail == "demain" and tense == ":If":
            pass
        elif obj := re.fullmatch(r"(un|une|le|la) (" + WORD + ")", tail):
            noun = fr.noun(obj[2])
            if not noun or noun[0] != ("f" if obj[1] in ("la", "une") else "m"):
                return
            if obj[1] in ("le", "la") and fr.elides(obj[2]):
                return
            # Leave verbs with alternating auxiliary/argument frames to contextual review.
            if not any(re.search(r"/:V[^:]*t[^:]*_a:", tag) for tag in fr.morphology(verb)):
                return
        else:
            return
    person = fr.PERSON[subject]
    if any(i == person and t != tense for _, t, i in readings) and not any(
            i == person and t == tense for _, t, i in readings):
        return
    form = fr.conj.getConj(root, tense, inflection_audit.PERSON[person])
    if not form or (root, tense, person) not in inflection_audit.readings(form):
        return
    head = fr.phrase(subject, form)
    target = (head.capitalize() if line[0].isupper() else head) + line[m.end(2):]
    reasons = tuple(inflection_audit.describe(subject, form, root, tense, i) for i in range(3))
    return checked("conjugation", target, reasons)


def prove(line, *, confirm=False):
    if len(line)>150 or not re.fullmatch(r"[a-zà-öø-ÿœ0-9' -]+",line,re.I):
        return
    if re.search(r"\b(hier|demain|autrefois|quand|mais|parce|si|donc|car|ou|et(?! un ans?)|qui|que|yesterday)\b",line,re.I):
        return
    if not (m:=HEAD.match(line)):
        return determiner(line,0) or counted(line,0)
    subject,verb=checks.subject_of(m[1].lower()),m[2].lower()
    tail=line[m.end():].strip().lower()
    if result:=age(line,subject,verb,tail):
        return result
    if verb in {"le","la","les","me","te","nous","vous","en","lui","se","leur","y","ne"}:
        return
    person=fr.PERSON[subject]
    roots=present_roots(verb,person)
    options={fr.forms(lemma)[person] for lemma in roots}
    if len(options)!=1:
        return
    form=options.pop()
    root=" / ".join(sorted(roots))
    head=fr.phrase(subject,form)
    if line[0].isupper():
        head=head.capitalize()
    new=head+line[m.end():]
    if clean(new)==line and tail:
        if proof:=counted(line,m.end()+1):
            return proof
        if proof:=determiner(line,m.end()+1):
            return proof
    if verb==form and subject=="je" and fr.elides(form) and (confirm or clean(new)!=line):
        zh,en,french=start_sound(form)
        return checked("elision",new,(
            f"{form} 以{zh}开头，主语 je 省音为 j’。动词形式 {form} 保持不变。",
            f"{form} starts with {en}, so je elides to j’. The verb form {form} stays the same.",
            f"« {form} » commence par {french}. Le pronom « je » s’élide en « j’ ». La forme verbale « {form} » reste la même."))
    if clean(new)==line:
        if confirm and all(root not in {"être","avoir"} for root in roots) and not re.search(
                r"\b(?:ans?|ne|pas|ni|plus|jamais|aucun|aucune|sans|un|une|le|la|les|des|du)\b",tail):
            return checked("verb",new,person_reason(subject,root,form))
        return
    if verb==form and subject=="je":
        return
    reasons=person_reason(subject,root,form)
    if subject=="je" and fr.elides(form):
        reasons=tuple(a+" "+b for a,b in zip(reasons,("这里 je 还要省音为 j’。",
            "Here je also elides to j’.","Ici, je s’élide aussi en j’.")))
    return checked("verb",new,reasons)


# Keep the quoted text separate from the learner's theory about it.
OTHER_TASK = re.compile(
    r"翻[译譯]|[别不]纠错|不要改|不要解释|只给|怎么读|发音|读音|什么意思|造句|近义|反义|同义|疑问句|否定句|换成|教材|原文|"
    r"\b(?:translat\w*|tradui\w*|traduction|pronon\w*|pronunc\w*|means?(?! that\b)|meaning|say in|example\w*|exemple\w*|"
    r"rewrite|rephrase|replace|remplace\w*|another|autre|negative|negation|question|without explanation|just the answer|"
    r"anglais|chinois|mandarin|english|chinese|textbook|page|workbook|dire en)\b",re.I)
EDIT_CUE = re.compile(
    r"批改|纠错|改错|检查|改正|哪[里儿].{0,6}(?:错|问题)|哪里不对|写得对|对不对|自然吗|有毛病|"
    r"\b(?:fix|check|correct|wrong|error|mistake|incorrect|off about|grammatical|corrige\w*|vérifi\w*|relire|"
    r"erreur|faute|explication|incorrecte?|grammaticalement)\b",re.I)
THEORIES = {
    "possessive": r"阴性|阳性|性别|物主|\b(?:possess\w*|gender|masculin\w*|feminin\w*|féminin\w*|genre)\b",
    "article": r"阴性|阳性|性别|冠词|\b(?:article|gender|masculin\w*|feminin\w*|féminin\w*|genre)\b",
    "number": r"复数|单数|数量|单复数|加\s*[sx]|\b(?:plur\w*|singul\w*|number|noun|nom|[sx] (?:ending|à la fin))\b",
    "elision": r"省音|撇号|缩合|时态|变位|\b(?:apostroph\w*|[ée]lision|tense|temps|conjug\w*|devrait devenir)\b",
    "conjugation": r"时态|人称|tense|temps|person",
    "verb": r"主语|动词|时态|变位|人称|\b(?:person\w*|subject|sujet|verb\w*|conjug\w*|tense|temps)\b",
    "age": r"年龄|岁|时态|\b(?:age|âge|avoir|être|tense|temps)\b"
}


def conversational(prompt):
    """Accept a single correction task. Never merge two different quotations."""
    q=clean(prompt)
    if len(q)>280:
        return
    quoted=re.findall(QUOTE,q)
    if not 1<=len(quoted)<=2:
        return
    wrapper=re.sub(QUOTE," ",q)
    if OTHER_TASK.search(wrapper):
        return
    if re.search(r"\b(?:instead of|keep the|into the|make it|passé|futur|imparfait|past tense|future tense|subjunctive)\b|过去时|将来时|虚拟式|改成|变成否定|比较|区别|对比|别改|不改|举例|是否能用别的|换个|近义词|复述|改写|出处|替换|原形|不定式|连读|读法|同义|词源|单词表|语音|\b(?:infinitive|tense conversion|etymology|other ways|alternative|compare|comparison|explain the difference|dictionary|synonym|spell out)\b",wrapper,re.I):
        return
    results=[prove(x.strip(" .!?"),confirm=True) for x in quoted]
    proof=results[0]
    if not proof or not all(other and other.answer.casefold()==proof.answer.casefold() for other in results):
        return
    if proof.kind=="possessive" and re.search(r"阳性|阴性|genre|gender|masculin|féminin|feminine",wrapper,re.I):
        labels=("物主限定词的形式不会改变名词的性。","The possessive form does not change the noun’s gender.",
                "La forme du possessif ne change pas le genre du nom.")
        return Proof(proof.kind,proof.answer,tuple(a+" "+b for a,b in zip(labels,proof.reasons)))
    if EDIT_CUE.search(wrapper) or re.search(THEORIES[proof.kind],wrapper,re.I):
        return proof


def direct(prompt):
    sources=extract(prompt)
    if not sources:
        return conversational(prompt)
    if len(sources) == 1 and REQUEST.match(clean(prompt)) and (fact := nonpresent(sources[0])):
        return fact
    proofs=[prove(line) for line in sources]
    if not proofs[0] and re.search(QUOTE,prompt):
        return conversational(prompt)
    if proofs[0] and all(proof and proof.answer.casefold()==proofs[0].answer.casefold() for proof in proofs):
        return proofs[0]


FOLLOW = re.compile(
    r"(?:why|pourquoi|为什么|为何)(?: did (?:you change (?:this|the) (?:noun|article|verb|pronoun)|the (?:verb|noun|article) change)|"
    r" (?:this|the) (?:apostrophe|ending|article|change)| (?:cette|ce|cet) (?:apostrophe|article|changement|terminaison)|"
    r" (?:avoir|être) ici|(?:要|这里|要这样)?(?:换|改)(?:了|成|这个)?(?:物主词|物主限定词|动词|名词|冠词|复数)?|要省音|这么改|这样改)?",re.I)


def refers_back(q):
    # A new lexical item, name or tense request may change the topic.
    allowed=set(("why how is isnt isn't that this the was were it does did you change changed "
                 "now just a an wrong right same different correct here noun article masculine "
                 "feminine plural singular verb tense person ending gender apostrophe possessive "
                 "form but so then or instead really agree in at end of to put add suffix "
                 "pourquoi mais est-ce nom au du le la ici genre un une son sa en singulier "
                 "masculin féminin pluriel verbe temps personne fin tu as mis ajouté à on ce x s").split())
    words=re.findall(r"[a-zà-ÿœ'-]+",q.lower())
    if any(w not in allowed for w in words):
        return False
    return not re.search(r"[:：«»“”\d]|改成|换成|再来|将来|过去|翻译|别的|其他|例句|哪一课",q)


def review(item):
    if item.context.strip() or item.practice.strip() or item.strict or item.style=="guided":
        return
    if proof:=direct(item.prompt):
        return proof
    q=clean(item.prompt).strip(" ?？.!。！")
    if not item.turns or len(q)>86 or OTHER_TASK.search(q):
        return
    turn=item.turns[-1]
    previous=direct(turn.question)
    if previous and clean(turn.answer.split("\n")[0]).strip(". ").casefold()==clean(previous.answer).strip(". ").casefold():
        if FOLLOW.fullmatch(q):
            return previous
        if re.search(THEORIES[previous.kind],q,re.I) and re.fullmatch(
                r"(?:why|what|is|isn't|does|but|pourquoi|est-ce|mais|这是|那|为什么|是不是|这个|这里|所以|怎么).+",q,re.I
        ) and refers_back(q):
            if previous.kind in ("verb","age") and re.search(r"时态|tense|temps",q,re.I):
                note=("这里仍然是现在时。","The tense stays in the present.","Le temps reste le présent.")
                return Proof(previous.kind,previous.answer,tuple(a+" "+b for a,b in zip(note,previous.reasons)))
            return previous


def proposal(item):
    """A broader extraction for auditing a draft, never for answering a compound task."""
    if item.strict or item.context or item.practice:
        return
    if not re.search(r"纠错|改错|为什么|改正|纠正|解释|\b(?:corrige\w*|why|fix|correct\w*|explain|pourquoi|erreur|wrong)\b",item.prompt,re.I):
        return
    if proof:=review(item):
        return proof
    quotes=re.findall(QUOTE,item.prompt)
    if len(quotes)==1:
        return prove(clean(quotes[0]).strip(" !?."))
    if not quotes and len(parts:=re.split("[:：]",item.prompt))==2:
        return prove(clean(parts[1]).strip(" !?."))


def explicit_facts(text):
    """Compare positive lexical claims to attestations, independently of topic."""
    low=re.sub(r"[«»“”]", "", text)
    for word,label in re.findall(
        rf"(?<![a-zà-ÿ])({WORD})\s*(?:是(?:一个)?|为|is (?:a |an )?|est (?:un |une )?)"
        r"(?:名词|nom |noun )?(阴性|阳性|feminine|masculine|féminin|masculin)",low):
        entry=fr.noun(word)
        if entry and entry[0]!=("f" if label.startswith(("f","阴")) else "m"):
            raise checks.Rejected("The stated gender contradicts the noun entry.")
    for base,plural in re.findall(
        rf"(?:plural (?:form )?of |pluriel de )({WORD}) (?:is|est) ({WORD})",low
    )+re.findall(rf"({WORD})\s*的复数(?:形式)?是\s*({WORD})",low):
        if (known:=fr.plural_form(base)) and known!=plural:
            raise checks.Rejected("The stated plural contradicts the lexical entry.")
    people="|".join(fr.PERSON)
    person_pattern=r"(first|second|third|première|deuxième|troisième|第一|第二|第三)"
    count_pattern=r"(singular|plural|singulier|pluriel|单数|复数)"
    for subject,ordinal,number in re.findall(
            rf"(?<![a-zà-ÿ])({people})\s*(?:is |est |是)(?:the |la )?{person_pattern}"
            rf"(?:[ -]person | personne du |人称){count_pattern}",low):
        index=("first","second","third","première","deuxième","troisième","第一","第二","第三").index(ordinal)%3
        if (subject=="vous" and index==1) or subject=="on":
            continue  # Semantic number may differ from grammatical agreement.
        if number in ("plural","pluriel","复数"):
            index+=3
        if fr.PERSON[subject]!=index:
            raise checks.Rejected("Check the stated person and number against the subject.")
    for subject,word in re.findall(
            rf"(?:with |avec |主语(?:是|为)?\s*)({people})\s*[,，]?\s*"
            rf"(?:use |we use |on (?:écrit|emploie|utilise) |用|对应)\s*({WORD})",low):
        if any(":Ip" in t and "/:V" in t for t in fr.morphology(word)) and not set(checks.analyses(subject,word)):
            raise checks.Rejected("The claimed present form does not match this subject.")


def audit(item, text):
    """Reject direct contradictions and high confidence unrelated rationales.

    The classifier may request a retry. It cannot accept a fact, modify the
    learner's words or produce a replacement on its own.
    """
    import reason_model
    low=clean(text).casefold().replace("*","").replace("\x60","")
    if item.strict or not re.search(
            r"解释|为什么|动词|语法|时态|人称|改错|纠错|纠正|改正|变位|\b(?:tense|temps|grammar|correct\w*|fix|why|explain|"
            r"verb\w*|conjug\w*|corrige\w*|explique\w*|pourquoi|wrong|accord)\b", item.prompt, re.I):
        return
    inflection_audit.validate(text)
    if re.search(r"(?:\b(?:ils|elles)\b|第三人称复数|third person plural|troisième personne du pluriel)",low):
        if re.search(r"(?:verb\w*|动词|词尾|terminaison).{0,30}(?<!不)(?<!不能)(?<!not )(?:加上?|ajout\w*|add(?:s|ing)?|takes?)\s*(?:an? |un )?['\"« -]*s(?![a-z])|"
                     r"(?<!not )(?:ajout\w*|add(?:s|ing)?)\s*(?:an? |un )?['\"« -]*s['\"» ]+.{0,16}(?:verb|terminaison)",low):
            raise checks.Rejected("Verify the actual third-person plural conjugation. Do not apply a noun suffix to a verb.")
    explicit_facts(low)
    proof=proposal(item)
    if not proof:
        return
    answer=clean(proof.answer).casefold().rstrip(".")
    explanation=low.replace(answer," ").strip(" .\n")
    if not explanation:
        return
    if re.search(r"\b(?:not|never|pas|aucun|without)\b|没有|并非|不是|不需要|不用",explanation):
        return
    if proof.kind=="elision" and re.search(r"(?:changes?|correct|modifier|changer|改变|修改)(?: the | la |了|的是)?(?:conjugation|conjugaison|动词变位)",explanation):
        raise checks.Rejected("Check apostrophe use. A pronoun or article elision alone does not change conjugation.")
    if proof.kind=="age" and re.search(r"(?:use|emploie|utilise|用)\s*['« ]*être.{0,24}(?:age|âge|年龄)",explanation):
        raise checks.Rejected("Use avoir to express age.")
    if proof.kind=="possessive" and re.search(r"(?:becomes? masculine|devient masculin|变成阳性)",explanation):
        raise checks.Rejected("A change of possessive does not change the gender of the noun.")
    label, confidence=reason_model.predict(explanation)
    adjacent={"possessive":{"article","elision"},"age":{"verb","number","elision"},
              "elision":{"article","verb"},"article":{"elision","possessive"}}
    if confidence>=.88 and label!=proof.kind and label not in adjacent.get(proof.kind,set()):
        raise checks.Rejected("Check relevance. Explain the specific "+proof.kind+" change without introducing another rule.")
