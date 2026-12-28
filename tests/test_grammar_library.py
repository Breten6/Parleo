import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import core
from tutor import Turn
from grammar_library import CARDS
from grammar_match import answer


PROBES = {
    "amount":"What does en replace in j’en ai deux?",
    "place":"J’y vais 中 y 指什么地点？",
    "reflexive":"Pourquoi utilise-t-on deux nous dans nous nous levons ?",
    "negative-position":"Where do ne and pas go in a negative sentence?",
    "near":"为什么近期将来时用 aller 加原形？",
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
    "stressed":"avec lui 的 lui 可以指女性吗？",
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
                  "avec lui 能翻译成什么？","解释 pourquoi 和 parce que", "Je ne pense pas que tu sois là. 为什么用虚拟式？"):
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

    def test_contextual_edits_require_a_matching_prior_rule(self):
        def link(q):
            return dict(question=q,answer=ask(q)["text"])
        history = [link("为什么 ils sont entrés 要配合？")]
        self.assertEqual(ask("改成阴性单数",turns=history)["text"],"Elle est entrée.")
        self.assertEqual(ask("改成男性复数",turns=history)["text"],"Ils sont entrés.")
        history[0]["answer"]="Some unrelated statement"
        self.assertIsNone(ask("改成阴性单数",turns=history))
        history = [link("为什么阴性要用 mon école 不用 ma？")]
        q="再给一个例子"
        history.append(dict(question=q,answer=ask(q,turns=history)["text"]))
        self.assertTrue(ask("中间放 nouvelle 呢？",turns=history)["text"].startswith("ma nouvelle école"))
        self.assertIn("mon ancienne école",ask("中间加 ancienne 呢？",turns=history)["text"])
        self.assertIsNone(ask("中间放 grand 呢？",turns=history))
        self.assertIsNone(ask("中间放 nouvelle 呢？",turns=history[1:]))

    def test_constrained_transform_and_instruction_boundaries(self):
        for sentence in ("Il faut dormir.", "Il faut partir tôt."):
            r=ask("Make it negative.",turns=[dict(question="Example",answer=sentence)])
            self.assertEqual(r,{"text":sentence.replace("Il faut","Il ne faut pas")})
        for sentence in ("Il faut acheter des livres.","Il faut que je parte.","Il faut partir. Il faut courir."):
            self.assertIsNone(ask("Make it negative.",turns=[dict(question="Example",answer=sentence)]))
        self.assertIn("没有说明",ask("Veuillez valider votre billet 是什么意思？")["text"])
        self.assertIsNone(ask("Il faut valider le ticket à 15 heures. 这句话要求乘客做什么？"))

    def test_glide_patch_only_on_exact_aligned_reading(self):
        import ipa_engine
        with patch("ipa_engine.subprocess.run") as engine:
            engine.return_value.stdout="dəpyi | dəpyi"
            self.assertEqual(ipa_engine.transcribe("Depuis, depuis"),"dəpɥi | dəpɥi")
            self.assertEqual(ipa_engine.transcribe("depuis hier soir"),"dəpyi | dəpyi")
            engine.return_value.stdout="dəpyiz"
            self.assertEqual(ipa_engine.transcribe("depuis"),"dəpyiz")

    def test_contrast_and_followup_state(self):
        self.assertEqual(ask("pour lui 可以是女性吗？")["grammar"]["key"],"stressed")
        self.assertEqual(ask("je lui parle，lui 可以指女性吗？")["grammar"]["key"],"indirect")
        self.assertIn("Mes filles ont 7 ans.",ask("My daughters are seven. How do I give their age with avoir?")["text"])
        q = "她们走了。为什么 elles sont parties 是阴性复数？"
        turns = [dict(question=q,answer=ask(q)["text"])]
        q = "改为阳性单数。"
        turns.append(dict(question=q,answer=ask(q,turns=turns)["text"]))
        self.assertEqual(ask("加上昨晚",turns=turns)["text"],"Il est parti hier soir.")
        turns[-1]["answer"]="Une autre réponse."
        self.assertIsNone(ask("加上昨晚",turns=turns))

    def test_predicative_question_agreement(self):
        from teaching_checks import polish_sentence
        self.assertEqual(polish_sentence("Quel est votre adresse ?"), "Quelle est votre adresse ?")
        self.assertEqual(polish_sentence("Quelle est ton prénom ?"), "Quel est ton prénom ?")
        for text in ("Quel est votre code postal ?", "« Quel est votre adresse ? »", "Quel est votre xyzzy ?"):
            self.assertEqual(polish_sentence(text), text)
