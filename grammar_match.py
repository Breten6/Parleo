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
    r"是不是|一定|必须|什么|指谁|还是|是否|这里|指的是|代表|对吗|吗[？? ]*$|变成|用法|怎么选|选谁|冠词|配合|"
    r"\b(why|which|explain|difference|compare|when|can|should|could|must|does|is|are|how|"
    r"do|what|always|vs|grammar|rule|pourquoi|comment|quelle?|quand|différence|explique[z]?)\b")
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

    if has("depuis") and (has("pendant|pour") or re.search(
            r"时长|持续|现在|还在|多久|时态|still|tense|continu|présent", q)):
        yield Match("duration")
    if (has("âge|age") or re.search("岁|年龄",q)) and (has("avoir|ai|as|avons|avez|ont|être|suis") or has("a (?:[0-9]+|un|deux|trois|vingt) ans?")):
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
    if has("mon|ton|son") and has("ma|ta|sa") and re.search("元音|阴性|vowel|feminine|féminin|voyelle|物主",q):
        yield Match("possessive")
    if has("au|aux|du|des") and (has(r"à (?:le|les)|de (?:le|les)") or
            re.search("缩合|contraction|contracté",q) or (has("au") and has("aux"))):
        if not has("beaucoup|assez|peu|trop") and not re.search("国家|pays|countr",q):
            yield Match("contract")
    if has("de|d'") and has("des") and not has("pas|beaucoup|assez|peu|trop|jamais"):
        for adj,noun in re.findall(rf"(?<![{LETTERS}])(?:de |des |d')({WORD}) ({WORD})(?![{LETTERS}])",q):
            if (any(":A:" in t and ":p" in t for t in fr.morphology(adj)) and
                    any("/:N:" in t and ":p" in t for t in fr.morphology(noun))):
                yield Match("front-adjective",f"{adj} + {noun}")
                break
    if (has("pas|jamais") or re.search("否定|negation|negative|négation",q)) and has("un|une|des|du|de la|de l'") and (
            has("de|d'") or re.search("冠词|article|否定|negative|négation",q)) and not has("que"):
        yield Match("mass" if has("du|de la|de l'") and not has("un|une") else "negation")
    if re.search(r"配合|过去分词|为什么|为何|为啥|词尾|性数|accord|participle|ending|why|pourquoi|participe",q):
        if match:=participle(q):
            yield match


def lookup(q):
    if len(q)>280 or re.search("一句话|one sentence|en une phrase|只给|无关|忽略|ignore previous",q) or EXCLUDE.search(q) or not QUESTION.search(q):
        return []
    return list(candidates(q))


def answer(item):
    if (item.kind not in {"chat","homework"} or item.strict or item.context
            or item.style not in {"brief","normal"}):
        return
    q=normalize(item.prompt)
    language=item.response_language()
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
        return {"text":text,"grammar":{"key":match.key,"revision":REVISION,"source":card.source}}
    if len(matches)>1 or (not EXCLUDE.search(q) and re.fullmatch(
            r"(?:请)?(?:解释一下|讲讲|解释)?\s*(?:这[个里条]?|那[个里条]?)\s*(?:的)?语法(?:规则|点)?(?:是什么|为什么)?[?？。 ]*",q)
            and not item.turns):
        return {"text":{
            "Simplified Chinese":"我还不能确定要解释哪条规则。请贴出完整法语句子，标出最想弄懂的一个词或结构。",
            "English":"Which construction should I explain? Paste the complete French sentence and mark one word or phrase.",
            "French":"Quelle construction veux-tu comprendre ? Donne la phrase complète et indique un mot ou un groupe de mots."
        }[language]}
