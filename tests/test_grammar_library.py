import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import core
from tutor import Turn
from grammar_library import CARDS
from grammar_match import answer


PROBES = {
    "duration":"depuis 和 pendant 的用法有什么不同？",
    "age":"为什么法语说年龄要用 avoir？",
    "sensation":"Why do I say j’ai froid?",
    "degree":"très 和 beaucoup 怎么区分？",
    "quantity":"Why beaucoup de?",
    "contract":"为什么 à les 要变成 aux？",
    "negation":"为什么 pas un 变成 pas de？",
    "mass":"为什么否定中 du 变成 de？",
    "front-adjective":"de beaux livres 和 des beaux livres 哪个对？",
    "relative":"关系代词 qui 和 que 怎么选",
    "indirect":"lui 一定是男的吗？",
    "restrict":"ne ... que 是否表示否定？",
    "necessity":"il faut 后面接什么？",
    "impersonal":"il pleut 里的 il 指谁？",
    "on":"为什么 on 表示我们动词却用单数？",
    "identification":"C’est 和 il est 有什么区别？",
    "participle":"为什么 elles sont arrivées 要配合？",
    "knowledge":"savoir 和 connaître 有什么区别？",
    "possessive":"为什么阴性也能用 mon 而不用 ma？",
    "demonstrative":"怎么选 cet 和 cette？",
}


def ask(q, **kw):
    return answer(Turn(kind="chat",prompt=q,**kw))


class GrammarLibraryTests(unittest.TestCase):
    def test_rule_coverage_and_sources(self):
        self.assertEqual(set(PROBES),set(CARDS))
        for key,q in PROBES.items():
            for code,field in (("zh-CN","zh"),("en","en"),("fr","fr")):
                with self.subTest(key=key,language=code):
                    r=ask(q,language=code)
                    self.assertEqual(r["grammar"],dict(key=key,source=CARDS[key].source,revision=1))
                    self.assertIn(getattr(CARDS[key],field),r["text"])
                    self.assertIn(CARDS[key].examples[0],r["text"])

    def test_no_transfer_of_reference_trust(self):
        for q in ("Is there a minimum age?", "Pourquoi est-ce que tu ne viens jamais ?", "Il faut composter votre billet. composter 要做什么？","Translate il faut partir",
                  "Il faut partir. Quelle heure est-il ?", "我跟 lui 有什么故事？", "为什么 elles sont arrivé？",
                  "elle est contente 为什么有 e？","说明 leur 的物主限定词用法是什么",
                  "为什么 avec lui 指男性？","解释 pourquoi 和 parce que", "Je ne pense pas que tu sois là. 为什么用虚拟式？"):
            self.assertIsNone(ask(q),q)
        for setting in [dict(context="a reference"),dict(strict=True),dict(style="guided"),dict(style="detailed", detailed=True)]:
            self.assertIsNone(ask(PROBES["duration"],**setting))
        self.assertEqual(ask(PROBES["degree"],style="normal",detailed=True)["grammar"]["key"],"degree")
        self.assertNotIn("grammar",ask("解释一下这个语法"))
        self.assertNotIn("grammar",ask("解释 très 和 beaucoup 的区别以及 savoir 和 connaître 的区别"))

    def test_anchored_example_and_fresh_topic(self):
        q=PROBES["duration"]
        turns=[dict(question=q,answer=ask(q)["text"])]
        self.assertEqual(ask("再给一个例句",turns=turns)["text"],CARDS["duration"].examples[1])
        self.assertEqual(ask(PROBES["degree"],turns=turns)["grammar"]["key"],"degree")
        turns[0]["answer"]="Unrelated reply"
        self.assertIsNone(ask("再给一个例句",turns=turns))

    @patch("tutor.complete",side_effect=AssertionError("Unexpected inference"))
    def test_served_without_model_or_learner_text_in_metadata(self, model):
        c=TestClient(core,headers={"X-Parleo":"tutor"})
        r=c.post("/tutor/reply",json=dict(kind="chat",prompt=PROBES["participle"]))
        self.assertEqual(r.status_code,200)
        self.assertIn("arriver → sont arrivées",r.json()["text"])
        self.assertEqual(r.json()["grammar"]["source"],"tap3")
        model.assert_not_called()

    def test_coverage_ledger_matches_sources_and_browser(self):
        import re
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        ledger = (root / "docs/grammar-library.md").read_text()
        browser = (root / "web/chat.js").read_text()
        allow = re.search(r"typeof source==='string'&&/(.*?)/\.test\(source\)", browser)
        self.assertIsNotNone(allow)
        references = dict(re.findall(r"^\| ([a-z-]+) \| .*?\]\[(\w+)\] \|$", ledger, re.M))
        self.assertEqual(references, {key: card.source for key, card in CARDS.items()})
        for key, card in CARDS.items():
            self.assertRegex(card.source, allow[1])
            self.assertIn(f"[{card.source}]: https://www.laits.utexas.edu/tex/gr/{card.source}.html", ledger)
            self.assertEqual(len(set(card.examples)), 2)
            self.assertTrue(all(card.examples))
            self.assertTrue(all((card.en, card.fr, card.zh)))
        for unsafe in ("prep1#fragment", "//other.example", "../tap3", "http://invalid"):
            self.assertNotRegex(unsafe, allow[1])
