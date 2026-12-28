"""Search local student pages. Only server-owned, cross-checked spans can be cited."""
import hashlib
import json
import re
import unicodedata
from functools import lru_cache
from typing import Literal

from pydantic import BaseModel, Field

from sentence_writing import ACTIVITIES


def normalize(text):
    text = unicodedata.normalize("NFC", text).replace("’", "'").replace(" ", " ")
    return re.sub(r"\s+", " ", text).strip()


def key(text):
    return normalize(text).casefold().strip(" .!?…")


def common_sentences(first, second):
    """Keep contiguous text with a sentence boundary, never stitch column fragments by similarity."""
    other = normalize(second)
    output = []
    for line in re.split(
        r"\n(?=(?:\d+ )?[-–] |[A-ZÀ-Ü][^\n]{0,16} - |[A-ZÀ-Ü]{3,}|\d+\.|\S+@)", first
    ):
        line = re.sub(r"^(?:\d+ )?(?:[A-ZÀ-Ü][\w ]{0,15} )?[-–] ", "", line.strip())
        for part in re.split(r"(?<=[.!?])[?]?\d*\s+|\n(?=[A-ZÀ-Ü][a-zà-ÿ]+\b)", line):
            s = normalize(part)
            if not 7 <= len(s) <= 175 or len(s.split()) < 2:
                continue
            if not re.fullmatch(r"[A-ZÀ-ÜŒ][a-zA-ZÀ-ÿœŒ0-9’' ,:;-]+[.?!]", s):
                continue
            if re.search(
                r"\d{4}|\b[A-ZÀ-Ü]{3}|\b(?:Vocabulaire|Grammaire|Notes|Leçon)\b|\b\w+'[, ]|\d+ [A-ZÀ-Ü][a-zà-ÿ]+ ",
                s,
            ):
                continue
            if s in other and s not in output:
                output.append(s)
    return output


@lru_cache(maxsize=2)
def load_index(pdf, index, signature):
    data = json.loads(index.read_text())
    with pdf.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != data["pdf"]:
            return {}
    return data["pages"]


def read_pages(root, pages):
    pdf, index = root / "references/student.pdf", root / "lesson-index.json"
    try:
        sig = tuple(
            (p.stat().st_mtime_ns, p.stat().st_size, p.stat().st_ino)
            for p in (pdf, index)
        )
        corpus = load_index(pdf, index, sig)
        for unit, number, page in pages:
            n = page["pdf"]
            entry = corpus.get(str(n))
            if not entry:
                continue
            raw = (root / "p0/student" / f"{n}.txt").read_bytes()
            if hashlib.sha256(raw).hexdigest() != entry["source"]:
                continue
            original = normalize(raw.decode())
            for s in entry["rows"]:
                if s in original:
                    yield dict(
                        text=s, unit=unit, number=number, pdf=n, printed=page["printed"]
                    )
    except (KeyError, TypeError, ValueError, OSError, AttributeError):
        return


class Search(BaseModel):
    prompt: str = Field(min_length=1, max_length=6000)
    lessons: list[str] = Field(min_length=1, max_length=45)
    language: Literal["zh-CN", "en", "fr"] = "zh-CN"
    quote: str = Field(default="", max_length=500)
    focus: str = Field(default="", max_length=500)
    required: bool = False
    page: int | None = None
    batch: bool = False
    semantic: bool = False
    strict: bool = False


# Semantic expansion is independent of the book edition. An expansion alone
# never authorizes a claim or a citation.
NOMINALS = {
    "lire": "la lecture",
    "danser": "la danse",
    "prendre des photos": "la photo",
    "la photographie": "la photo",
    "nager": "la natation",
    "chanter": "le chant",
    "courir": "la course",
    "voyager": "les voyages",
    "écouter de la musique": "la musique",
    "aller au cinéma": "le cinéma",
    "jouer au football": "le football",
    "jouer au basket": "le basket",
    "cuisiner": "la cuisine",
}
ROLES = {
    "photographe": ("摄影师", "photographer"),
    "danseur": ("舞者", "dancer"),
    "lecteur": ("读者", "reader"),
    "chanteur": ("歌手", "singer"),
    "musicien": ("音乐人", "musician"),
    "nageur": ("游泳者", "swimmer"),
}
REPHRASE = re.compile(
    r"简单|简短|简洁|换个|换一|另一种|别的说法|说法|表达|更短|改写|还能怎么说|simpler|shorter|another way|plus simple|autrement",
    re.I,
)


def activity(value):
    text = key(value)
    if re.search(r"不喜欢|没喜欢|ne |n'aime|don't|不爱|他喜欢|她喜欢|你喜欢", text):
        return None
    cn = re.search(r"我喜欢([一-鿿]+?)(?:呢|怎么说|用法语|用法文|的说法|怎么表达|怎么讲|[^一-鿿]|$)", text)
    if cn and (v := ACTIVITIES.get(cn[1])):
        return NOMINALS.get(v, v)
    if text.startswith("j'aime "):
        obj = text[7:]
        if obj in NOMINALS or obj in NOMINALS.values() or obj in ACTIVITIES.values():
            return NOMINALS.get(obj, obj)
    return None


def attested_activity(obj, rows):
    # Keep the supporting passage separate from any shortened A1 rewrite.
    pattern = re.compile(r"^j'aime (?:beaucoup )?" + re.escape(obj) + r"(?=$|,| et )")
    candidates = [r for r in rows if pattern.search(key(r["text"]))]
    if not candidates:
        return None
    return min(candidates, key=lambda r: len(r["text"]))


# Bilingual retrieval hints, never displayed as evidence. A candidate must satisfy
# all lexical constraints and the expected speech act. Uncovered intents go to
# the bounded selector rather than a web search or free-form generation.
CUES = (
    (r"多少钱|价钱|价格|问价|how much|price|combien", r"\bcombien\b", r"coût|prix|fait"),
    (r"几点|时间|what time|quelle heure", r"\bheure", r"quel|est"),
    (
        r"问候|近况|最近好吗|你好吗|how are|prendre des nouvelles",
        r"\b(?:vas|allez|va)\b",
        r"comment|bien|ça",
    ),
    (r"年龄|几岁|多大|how old|quel âge", r"\bâge\b", r"\bquel"),
    (r"谁|who is|qui est", r"\bqui\b", r"est|sont"),
    (r"什么名字|怎么称呼|叫什么|your name", r"nom|appel", r"comment|quel"),
    (r"电话|手机号|phone number", r"numéro|téléphone", r"quel|téléphone"),
    (r"邮箱|电子邮件|e-mail", r"e-mail|courriel", r"adresse"),
    (r"地址|住址|address", r"\badresse\b", r"quel|où"),
    (r"住在哪|住哪|where.*live", r"habit", r"où|quel"),
    (r"国籍|nationality", r"nationalité", r"quel|est"),
    (r"步行|走路|on foot|walk there", r"\bà pied\b", r"\b(?:vais|va|aller|allez|allons)\b"),
    (r"地铁|metro|subway", r"\bmétro\b", r"prenez|prendre|en"),
    (r"骑车|骑自行车|by bike", r"vélo", r"à vélo"),
    (r"向左|左转|turn left", r"gauche", r"tourn"),
    (r"向右|右转|turn right", r"droite", r"tourn"),
    (r"直走|一直走|straight ahead", r"tout droit", r"continu|all"),
    (r"谢谢|道谢|thank", r"merci", r"merci"),
    (r"再见|告别|goodbye", r"au revoir|à bientôt", r"au revoir|à bientôt"),
    (r"自我介绍|introduce myself", r"je m'appelle", r"je m'appelle"),
    (r"职业|工作|profession", r"profession|travail", r"quel|que|où"),
)


def cue_candidates(q, rows):
    if re.search(r"不是|不想|不喜欢|否定|为什么|语法|不同|解释|why|negative|explain", q, re.I):
        return []
    question = re.search(r"怎么问|如何问|询问|问对方|问价|how (?:do you |to )?ask", q, re.I)
    # Factual questions (who did X, how much did it cost) need semantic
    # selection. A generic question sharing one noun is not an answer.
    if not question and not re.search(
        r"问候|告别|自我介绍|步行|走路|on foot|introduce myself|goodbye", q, re.I
    ):
        return []
    for intent, a, b in CUES:
        if not re.search(intent, q, re.I):
            continue
        matches = [
            r
            for r in rows
            if re.search(a, key(r["text"]))
            and re.search(b, key(r["text"]))
            and (not question or r["text"].endswith("?"))
        ]
        if not matches:
            return []
        if re.search(r"您|正式|礼貌|formal|polite", q, re.I):
            matches = [
                r for r in matches if re.search(r"\b(?:vous|votre)\b", key(r["text"]))
            ]
        if re.search("我|myself|I ", q):
            matches = [r for r in matches if re.search(r"\bj[e']", key(r["text"]))]
        return sorted(matches, key=lambda r: len(key(r["text"])))
    return []


def select_excerpt(prompt, rows, generate):
    """Model may select a row, never supply text, a PDF number or a verdict."""
    if not rows:
        return None
    # Prefer the first occurrence in the highest-priority lesson. If the
    # same question also occurs with a discourse prefix, use the independently
    # attested standalone form. Never trim text to make a quote.
    unique = {}
    for row in rows:
        unique.setdefault(key(row["text"]), row)
    shortlist = [
        row
        for k, row in unique.items()
        if not any(
            k.startswith(prefix) and k[len(prefix) :] in unique
            for prefix in ("et ", "alors, ", "oui, ", "non, ")
        )
    ]
    if len(shortlist) > 85:
        # Pick a lesson using titles and vocabulary rather than truncating to
        # only the first lessons. A failed choice carries no evidence.
        groups = {}
        for row in shortlist:
            groups.setdefault((row["unit"], row["number"]), []).append(row)
        if len(groups) > 1:
            options = [group[0].get("topic", "") for group in groups.values()]
            choice = generate(
                "Choose the most relevant lesson by its theme and vocabulary. "
                + prompt,
                options,
            )
            if type(choice) is not int or not 1 <= choice <= len(options):
                return None
            shortlist = list(groups.values())[choice - 1]
        shortlist = shortlist[:85]
    answer = generate(prompt, [r["text"] for r in shortlist])
    if type(answer) is int and 1 <= answer <= len(shortlist):
        return shortlist[answer - 1]
    return None


def search(item, rows, generate):
    def tr(zh, en, fr):
        return {"zh-CN": zh, "en": en, "fr": fr}[item.language]

    q = normalize(item.prompt)

    def result(row, focus, text):
        ref = dict(
            id=f"v1:student:{row['pdf']}",
            kind="book",
            source="student",
            **{k: v for k, v in row.items() if k != "topic"},
        )
        return dict(
            text=text,
            sources=[ref],
            bookFocus=focus[:500],
            bookLesson=f"{row['unit']}:{row['number']}",
        )

    def absent():
        if not item.required:
            return None
        return dict(
            text=tr(
                "在指定范围内没找到能核实的原句。可以给我一个法语关键词或原页截图。",
                "I couldn’t verify a line in this scope. Try a French keyword or a page image.",
                "Je n’ai pas pu vérifier de phrase ici. Donne un mot français ou une image de la page.",
            ),
            sources=[],
            bookFocus=(item.quote or item.focus or q)[:500],
        )

    if not rows:
        return absent()
    if item.batch:
        # Preserve ordered translations. Attach only individually attested alternatives.
        refs, variants = [], []
        chunks = re.findall(r"[一-鿿]+", q)
        activities = [
            activity(x) or (activity("我喜欢" + x) if x in ACTIVITIES else None)
            for x in chunks
        ]
        for obj in dict.fromkeys(activities):
            if obj and (hit := attested_activity(obj, rows)):
                refs.extend(result(hit, "", "")["sources"])
                variants.append(hit["text"])
        return dict(sources=refs, excerpts=variants) if refs else None

    reform = bool(REPHRASE.search(q))
    target = item.quote or (
        item.focus
        if reform
        or re.fullmatch(
            r"(?:就是|是|我说的是)?[《〈]?你好[！!]?法语[》〉]?[啊呀呢的。？?]*|(?:那|在)?第.{1,3}课(?:里)?呢[？?]?",
            q,
        )
        else ""
    )
    obj = activity(q) or (
        activity(target) if not re.search("我喜欢|我不喜欢|怎么问|怎么说|怎样说|如何说", q) else None
    )
    if obj:
        hit = attested_activity(obj, rows)
        if not hit:
            return absent()
        example = "J’aime " + obj.replace("'", "’") + "."
        original = key(example) == key(hit["text"])
        answer = (
            example
            if original
            else example
            + "\n"
            + tr("按原句简化。原文为 ", "Adapted from: ", "Adapté de ")
            + hit["text"]
        )
        if item.strict:
            return result(hit, example, hit["text"])
        for word, (zh, en) in ROLES.items():
            if re.search(r"(?<![a-z])" + word + r"(?![a-z])", q, re.I):
                answer += "\n" + tr(
                    f"{word} 指人（{zh}）。这里说的是爱好。",
                    f"{word} refers to a person ({en}). Here the topic is a hobby.",
                    f"{word} désigne une personne. Ici, on parle d’un loisir.",
                )
        if reform and key(target) == key(example):
            answer += "\n" + tr(
                "这是教材里的简短表达，其他说法也可能成立。",
                "This is a short textbook form. Other wordings may work too.",
                "C’est une forme courte. D’autres formulations sont possibles.",
            )
        return result(hit, example, answer)

    # Never pass previous model prose as source evidence. Resolve an exact quote
    # before asking the model to rank semantically related snippets.
    quoted = re.search(r'[«“"]([^»”"]+)[»”"]', q)
    latin = re.findall(r"[a-zÀ-ÿA-ZœŒ][a-zÀ-ÿA-ZœŒ' -]{2,}", q)
    fragment = quoted[1] if quoted else target
    if (
        not fragment
        and re.search("[一-鿿]", q)
        and latin
        and re.search(r"有无|有没有|出现|包含|提到|在哪|有.{1,6}\b[a-zA-Z]", q)
    ):
        fragment = max(latin, key=len).strip()
    hit = None
    if fragment and re.search("[a-zA-Z]", fragment):
        phrase = key(fragment)
        if not phrase:
            return absent()
        hits = [
            r
            for r in rows
            if re.search(r"(?<!\w)" + re.escape(phrase) + r"(?!\w)", key(r["text"]))
        ]
        if hits and not reform and not re.search("怎么问|如何问|怎么说|为什么|哪里|做什么|哪边|是谁", q):
            hit = min(hits, key=lambda r: (key(r["text"]) != phrase, len(r["text"])))
        if (
            not hit
            and not hits
            and (quoted or re.search("有|出现|原句|原文|提到|contain|mention", q, re.I))
        ):
            return absent()
    if not hit and not fragment and (matches := cue_candidates(q, rows)):
        # Group useful variants without claiming that one wording is mandatory.
        variants = {}
        for r in matches:
            variants.setdefault(key(r["text"]).removeprefix("et "), r)
        top = list(variants.values())[:2]
        answer = result(top[0], top[0]["text"], "\n".join(x["text"] for x in top))
        for x in top[1:]:
            answer["sources"].extend(result(x, "", "")["sources"])
        return answer
    if not hit:
        if not (item.required or item.semantic):
            return None
        words = set(re.findall(r"[a-zà-ÿœ]{4,}", key(q + " " + target))) - {
            "lesson",
            "textbook",
            "book",
            "unit",
            "with",
            "page",
            "what",
            "from",
            "does",
            "find",
            "sentence",
            "leçon",
        }
        if words:
            rows = sorted(
                rows,
                key=lambda r: -len(
                    words.intersection(re.findall(r"[a-zà-ÿœ]+", key(r["text"])))
                ),
            )
        hit = select_excerpt(
            q + ("\nFocus: " + target if target else ""), rows, generate
        )
    if not hit:
        return absent()
    return result(
        hit,
        hit["text"],
        tr("可对照这句", "Compare this line", "Phrase à comparer") + "\n" + hit["text"],
    )
