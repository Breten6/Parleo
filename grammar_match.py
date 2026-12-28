"""Evidence-first routing for explicit grammar questions in the current chat."""
from dataclasses import dataclass
import re
import unicodedata

import french_tools as fr
from grammar_library import CARDS, REVISION

# Do not use Unicode word boundaries between Chinese and French.
LETTERS = "a-zà-öø-ÿœ"
WORD = rf"[{LETTERS}]{{1,35}}"
QUESTION = re.compile(
    r"何时|为什么|为何|为啥|怎么|如何|区别|区分|差别|不同|哪[个种]|能否|可以|能用|该用|规则|语法|解释|讲解|"
    r"是不是|一定|必须|什么|指谁|指什么|还是|是否|这里|指的是|代表|对吗|吗[？? ]*$|变成|用法|怎么选|选谁|冠词|配合|"
    r"\b(why|which|explain|difference|compare|when|can|should|could|must|does|is|are|how|"
    r"est-ce|do|what|always|vs|grammar|rule|pourquoi|comment|quelle?|quand|différence|explique[z]?)\b")
EXCLUDE = re.compile(
    r"怎么改|改成|改为|要做什么|翻译|造句|写一句|帮我写|怎么说|怎么问|用法语说|给我出|考我|默写| conjugate |变位表|发音|读音|音标|"
    r"课文|教材|练习册|只给|只要|不要解释|只解释第|别解释|逐句|每行|出题|纠正|改写|换成|整理成|"
    r"\b(?:translate|pronounce|pronunciation|ipa|rewrite|quiz|only the answer|no explanation|traduire|conjugate)\b")
MORE = re.compile(r"(?:请)?(?:再给我?一?个例[子句]|举个例[子句]|换个例[子句]|another example|un autre exemple)[。.？！!? ]*")


def normalize(text):
    return unicodedata.normalize("NFC", " ".join(text.lower().split())).replace("’", "'")


@dataclass(frozen=True)
class Match:
    key: str
    focus: str = ""


def participle(q):
    found = re.search(rf"(?<![{LETTERS}])(elles|ils|elle|il) (est|sont) ({WORD})(?![{LETTERS}])", q)
    if not found:
        return
    subject, aux, word = found.groups()
    plural = subject.endswith("s")
    if (aux == "sont") != plural:
        return
    suffix = (":f" if subject.startswith("elle") else ":m") + (":p" if plural else ":s")
    for tag in fr.morphology(word):
        root = tag[1:].split("/")[0]
        if root in {"aller", "partir", "venir", "revenir", "arriver", "rester", "entrer", "tomber"} and (
                "/:V" in tag and ":Q:" in tag and suffix in tag):
            return Match("participle", f"{root} → {aux} {word}")


def candidates(q):
    """Return applicable constructions. Do not break a tie by registration order."""
    def has(pattern):
        return re.search(rf"(?<![{LETTERS}])(?:{pattern})(?![{LETTERS}])", q)

    if has("futur proche") or re.search("近期将来时|近将来时", q) or (
            has("aller|vais|vas|allons|allez|vont") and re.search("原形|不定式|infinitive|infinitif", q)):
        if not re.search(r"imparfait|simple future|futur simple|简单将来|未完成",q):
            yield Match("near")
    if has("ne|n'") and has("pas") and re.search("哪里|位置|放在|顺序|where|order|place|placer|position|否定句",q) and not has("de|du|que|jamais|rien"):
        yield Match("negative-position")
    if has(r"nous nous|vous vous|je me|tu te|se lever|s'appeler|je m'appelle") and re.search(
            "自反|代词式|两个|重复|reflexive|twice|two|pronomin|réfléchi|deux",q) and not has("passé|impératif"):
        yield Match("reflexive")
    if has("y") and not has("il y a|en") and re.search("地点|代词|指什么|代替|replace|refer|lieu|remplace",q):
        yield Match("place")
    if has("en") and (has("j'en|tu en|il en|elle en|nous en|vous en|ils en|elles en") or has("pronom en")) and re.search("数量|代词|指什么|代替|replace|refer|stand for|quantité|remplace",q):
        noun=re.search(rf"\b(?:ordering|talking about|referring to|buying) ({WORD})\s*[.?]?$",q)
        if noun and any("/:N:" in t and ":p" in t for t in fr.morphology(noun[1])):
            yield Match("amount","en → "+noun[1])
        else:
            yield Match("amount")
    if has("depuis") and (has("pendant|pour") or re.search(
            r"时长|持续|现在|还在|多久|时态|still|tense|continu|présent", q)):
        yield Match("duration")
    if (has("âge|age") or re.search("岁|年龄",q)) and (has("avoir|ai|as|avons|avez|ont|être|suis") or has("a (?:[0-9]+|un|deux|trois|vingt) ans?")):
        age = re.search(r"\bmy (kids|children|sons|daughters) are (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|[1-9][0-9]?)\b(?![- ](?:months|days|weeks|and|or|hundred))",q)
        if age:
            children = {"sons":"fils","daughters":"filles"}.get(age[1],"enfants")
            n = "one two three four five six seven eight nine ten eleven twelve".split()
            number = int(age[2]) if age[2].isdigit() else n.index(age[2])+1
            yield Match("age",f"Mes {children} ont {number} " + ("an." if number==1 else "ans."))
        else:
            yield Match("age")
    if has("chaud|froid|faim|soif") and has("avoir|ai|as|avons|avez|ont|être|suis") and not has("météo|il fait"):
        yield Match("sensation")
    if has("très") and has("beaucoup") and not has("plus|moins|mieux"):
        yield Match("degree")
    if has("beaucoup|assez|peu|trop") and has("de|du|des|d'") and not has("très"):
        yield Match("quantity")
    if has("savoir|sais|sait") and has("connaître|connaitre|connais|connaît"):
        yield Match("knowledge")
    if (has("il faut|falloir") and not has("fallait|faudra")
            and re.search(r"要接|后|接什么|主语|不定式|用法|虚拟|语法|为什么|为何|必须|人称|指谁|subject|infinitive|why|subjunct|follow|pronoun|après|pourquoi|infinitif",q)):
        yield Match("necessity")
    if has("il (?:me|te|lui|nous|vous|leur) faut") and re.search(
            r"指|男|人称|主语|代表|refer|imperson|subject|pronoun|sujet",q):
        yield Match("necessity")
    if has("il pleut|il neige|il y a|il reste (?:du|des|une?|deux|trois|quatre|plusieurs|peu|assez)") and (
            re.search(r"指|男|人称|主语|代表|refer|imperson|subject|pronoun|sujet",q)):
        yield Match("impersonal")
    if has("on") and (has("nous") or has("on (?:va|est|a|fait|parle|mange|habite)") or re.search("人称|动词|变位|单数|复数|conjug",q)) and (
            re.search(r"我们|人称|变位|动词|单数|复数|\bwe\b|singul|plural|conjug|pluriel|accord",q)):
        yield Match("on")
    if has("c'est") and (has("il est|elle est") or re.search(
            r"阴性|阳性|性别|职业|冠词|介绍|gender|feminin|féminin|profession|article", q)):
        yield Match("identification")
    if has("qui") and has("que|qu'") and not re.search("疑问|interrogat|qui est-ce",q) and (
            re.search(r"关系|从句|relati|主语|宾语|怎么选|区别|区分|choose|difference|différence",q)):
        yield Match("relative")
    if has("(?:pour|avec|chez) (?:lui|elle)") and re.search("男|女|性别|gender|male|female|woman|man|féminin|masculin|重读|tonique|stressed",q):
        yield Match("stressed")
    if has("lui|leur") and not re.search(r"物主|possess|限定|leurs",q) and (has("coi") or re.search(r"间接|男|女|性别|gender|indirect|male|female|him|her|féminin",q)
                               or has("lui (?:parle|donne|téléphone|écris|écrit|dis|dit|prête|envoie)")) and not has("avec lui|chez lui|pour lui|à lui"):
        yield Match("indirect")
    if has(r"n(?:e\s*[.…-]+\s*|(?:e |')[^.!?？]{1,54} )qu(?:e|'[a-zà-öø-ÿœ]+)") and (re.search(
            r"限制|否定|只|完全|不|negative|restriction|only|négation|seulement",q)
            or re.search(r"ne\s*[.…-]+\s*que",q)) and not has("pas|jamais|plus|rien|personne"):
        if not has(r"(?:pense|crois|sais|dit|dis|veux|faut) que"):
            yield Match("restrict")
    if has("ce|cet|cette|ces") and has("cet|cette") and (
            len(set(re.findall(rf"(?<![{LETTERS}])(?:cet|cette|ce|ces)(?![{LETTERS}])",q)))>1
            or re.search("指示|demonstr|démonstr",q)):
        yield Match("demonstrative")
    if has("mon|ton|son") and has("ma|ta|sa") and re.search("元音|阴性|女性名词|vowel|feminine|féminin|voyelle|物主",q):
        yield Match("possessive")
    if has("au|aux|du|des") and (has(r"à (?:le|les)|de (?:le|les)") or
            re.search("缩合|contraction|contracté",q) or (has("au") and (has("aux") or (has("à la") and re.search("规则|区别|怎么选|difference|rule",q))))):
        if not has("beaucoup|assez|peu|trop") and not re.search("国家|pays|countr",q):
            yield Match("contract")
    if has("de|d'") and has("des") and not has("pas|beaucoup|assez|peu|trop|jamais"):
        for adj,noun in re.findall(rf"(?<![{LETTERS}])(?:de |des |d')({WORD}) ({WORD})(?![{LETTERS}])",q):
            if (any(":A:" in t and ":p" in t for t in fr.morphology(adj)) and
                    any("/:N:" in t and ":p" in t for t in fr.morphology(noun))):
                yield Match("front-adjective",f"{adj} + {noun}")
                break
    # "de et pas des" names two alternatives, not a negated verb.
    negated = re.sub(r"\b(?:de|des|du|et|plutôt)\s+pas\s+(?=des?\b|du\b)", "", q)
    if re.search(r"(?<![a-z])(?:pas|jamais)(?![a-z])|否定|negation|negative|négation",negated) and has("un|une|des|du|de la|de l'") and (
            has("de|d'") or re.search("冠词|article|否定|negative|négation",q)) and not has("que"):
        yield Match("mass" if has("du|de la|de l'") and not has("un|une") else "negation")
    if re.search(r"配合|过去分词|为什么|为何|为啥|词尾|性数|accord|participle|ending|why|pourquoi|participe",q):
        if match:=participle(q):
            yield match


def lookup(q):
    if len(q)>280 or re.search("一句话|one sentence|en une phrase|只给|无关|忽略|ignore previous",q) or EXCLUDE.search(q) or not QUESTION.search(q):
        return []
    return list(candidates(q))


def linked(key, text):
    return {"text":text, "grammar":{"key":key,"revision":REVISION,"source":CARDS[key].source}}


def anchored_edit(q, turns, language):
    """Derive a new form only from an adjacent, locally reproducible answer."""
    if not turns or not re.search("中间|单数|复数|时间|昨天|前天|昨晚|plural|pluriel", q):
        return
    prev = turns[-1]
    question = normalize(prev.question)
    time = re.fullmatch(r"(?:请|帮我)?(?:把时间)?(?:补上|加上|补充)(?:时间)?[，,:： ]*(昨天|前天|昨晚)[。.!！ ]*", q)
    if time and len(turns) > 1 and re.search("单数|复数", question):
        prior = anchored_edit(question, turns[-2:-1], language)
        if prior and prior["grammar"]["key"] == "participle" and prior["text"] == prev.answer.strip():
            when = {"昨天":"hier","前天":"avant-hier","昨晚":"hier soir"}[time[1]]
            return linked("participle",prior["text"][:-1]+" "+when+".")
        return
    if MORE.fullmatch(question) and len(turns) > 1:
        if prev.answer.strip() != CARDS["possessive"].examples[1]:
            return
        prev = turns[-2]
        question = normalize(prev.question)
    matches = lookup(question)
    if len(matches) != 1:
        return
    match = matches[0]
    card = CARDS[match.key]
    focus = match.focus + "\n\n" if match.focus else ""
    if prev.answer.strip() not in {focus + card.render(lang) for lang in ("Simplified Chinese","English","French")}:
        return
    if match.key == "contract" and re.fullmatch(
            r"(?:(?:请|能否?|可以)?再?(?:给我?|来|举|写)一?个?(?:带有?|含有?|用)?复数(?:名词)?的?例[句子]吗?|"
            r"(?:please )?(?:give (?:me )?)?(?:an? )?example (?:with a plural noun|in the plural)|"
            r"(?:donne )?un exemple au pluriel)[.?!。？！ ]*", q):
        return linked("contract", "à + les → aux · Je parle aux étudiants.\n\nde + les → des · Je parle des étudiants.")
    if match.key == "participle":
        change = re.fullmatch(r"(?:把主语)?(?:换成|改成|换为|改为)(单数|复数)?(女性|男性|阴性|阳性)(单数|复数)?(?:[，, ]*写出完整句子)?[。！？.?!]*", q)
        if not change or bool(change[1]) == bool(change[3]):
            return
        plural = (change[1] or change[3]) == "复数"
        female = change[2] in {"女性","阴性"}
        subject = ("Elle" if female else "Il") + ("s" if plural else "")
        root = match.focus.split(" → ")[0]
        tag = (":f" if female else ":m") + (":p" if plural else ":s")
        form = fr.conj.getConj(root, ":Q", tag)
        # Do not silently discard time, place or other complements.
        phrase = match.focus.split(" → ")[1]
        if form and len(re.findall(rf"(?<![{LETTERS}])(?:ils?|elles?) (?:est|sont) {WORD}",question)) == 1 and re.search(rf"{phrase}(?! [{LETTERS}])",question):
            return linked(match.key, f"{subject} {'sont' if plural else 'est'} {form}.")
    if match.key == "possessive":
        insert = re.fullmatch(rf"(?:那)?(?:如果)?(?:在)?中间(?:放|加|插入)(?:上|一个)? ?({WORD}) ?(?:呢|怎么说)?[？?。]*",q)
        pairs = re.findall(rf"(?<![{LETTERS}])(mon|ton|son|ma|ta|sa) ({WORD})", question)
        if not insert or not pairs:
            return
        adj = insert[1]
        family = {"mon":"ma","ton":"ta","son":"sa","ma":"ma","ta":"ta","sa":"sa"}
        choices = {(family[det],word) for det,word in pairs}
        if len(choices) != 1 or not any(":A:f:s" in t for t in fr.morphology(adj)):
            return
        base, word = choices.pop()
        if not fr.noun(word) or fr.noun(word)[0] != "f":
            return
        det = {"ma":"mon","ta":"ton","sa":"son"}[base] if fr.elides(adj) else base
        return linked(match.key, f"{det} {adj} {word}\n\n" + card.render(language).split("\n")[0])


# Negate one plain, affirmative infinitive construction. Never carry explanatory
# prose or a competing subordinate clause into the learner's new sentence.
def negate_obligation(q, turns):
    if not turns or not re.fullmatch(
            r"(?:(?:now |please )?make (?:it|that sentence|this sentence) negative|(?:改成|换成|变成)否定(?:句|形式))[.!。！ ]*", q):
        return
    if not re.search(r"example|exemple|例句|例子",turns[-1].question,re.I):
        return
    blocks = re.findall(r"(?<!\w)Il faut ([a-zà-öø-ÿœ'’ -]{2,100})\.", turns[-1].answer)
    infs = [s for s in blocks if any("/:V" in t and ":Y" in t for t in fr.morphology(s.split()[0]))]
    if len(infs) != 1 or re.search(r"\b(?:pas|ne|jamais|aucun|plus|des|du|un|une|et|ou)\b",infs[0]):
        return
    return {"text": "Il ne faut pas " + infs[0] + "."}


def literal_instruction(q, language):
    if re.fullmatch(r"[«“]? *(?:il faut |veuillez )?valider (?:le|votre|son) (?:ticket|billet|titre de transport) *[.»”]* *(?:这(?:条|句)(?:提示|话)?(?:要求|让)(?:乘客|我|我们)?做什么|是什么意思|什么意思)[?？。]*",q):
        return {"text": {
            "Simplified Chinese":"需要验票，让车票生效。原文没有说明具体时间、操作方式，也没说要交给工作人员。",
            "English":"Validate the ticket. The instruction does not specify when, how or whether staff are involved.",
            "French":"Il faut valider le titre de transport. La consigne ne précise ni le moment ni la méthode ni l’intervention d’un agent."
        }[language]}


def answer(item):
    if (item.kind not in {"chat","homework"} or item.strict or item.context
            or item.style not in {"brief","normal"}):
        return
    q=normalize(item.prompt)
    language=item.response_language()
    if result := (literal_instruction(q, language) or negate_obligation(q, item.turns)
                  or anchored_edit(q, item.turns, language)):
        return result
    follow=bool(MORE.fullmatch(q) and item.turns)
    matches=lookup(normalize(item.turns[-1].question) if follow else q)
    if len(matches)==1:
        match=matches[0]
        card=CARDS[match.key]
        if follow:
            if card.examples[0] not in item.turns[-1].answer:
                return
            text=card.examples[1]
        else:
            text=card.render(language)
            if match.focus:
                text=match.focus+"\n\n"+text
        return linked(match.key, text)
    if len(matches)>1 or (not EXCLUDE.search(q) and re.fullmatch(
            r"(?:请)?(?:解释一下|讲讲|解释)?\s*(?:这[个里条]?|那[个里条]?)\s*(?:的)?语法(?:规则|点)?(?:是什么|为什么)?[?？。 ]*",q)
            and not item.turns):
        return {"text":{
            "Simplified Chinese":"我还不能确定要解释哪条规则。请贴出完整法语句子，标出最想弄懂的一个词或结构。",
            "English":"Which construction should I explain? Paste the complete French sentence and mark one word or phrase.",
            "French":"Quelle construction veux-tu comprendre ? Donne la phrase complète et indique un mot ou un groupe de mots."
        }[language]}
