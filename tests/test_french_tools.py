"""Local dictionary and tutor integration. Never contacts a live model or profile."""
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient

import french_tools as tools
import local_model
import tutor
from study import core


class FrenchToolsTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(core,headers={"X-Parleo":"tutor"})

    def ask(self, prompt, **kwargs):
        with patch("tutor.complete", side_effect=AssertionError("unexpected generation")):
            response = self.client.post("/tutor/reply",json=dict(kind="chat",prompt=prompt,**kwargs))
        self.assertEqual(response.status_code,200)
        return response.json()["text"]

    def test_h_boundary(self):
        for query,expected in [("habiter的多种形态","j’habite"),("haïr的变位","je hais"),
                               ("héros的定冠词","le héros"),("hôtel的定冠词","l’hôtel"),
                               ("adresse用ton还是ta","ton adresse"),("maison用ton还是ta","ta maison"),
                               ("纠错 Je habite à Paris.","J’habite à Paris."),("纠错 Ta adresse est ici.","Ton adresse")]:
            with self.subTest(query=query):
                self.assertIn(expected,self.ask(query))

    def test_dictionary_and_history(self):
        old=[dict(question="habit的多种形态",answer="incorrect previous answer")]
        self.assertIn("衣服",self.ask(old[0]["question"]))
        self.assertIn("vous habitez",self.ask("habiter的多种形态",turns=old))
        self.assertIn("nous écrivons",self.ask("那 nous 呢？",turns=[dict(question="écrire的变位",answer="x")]))
        self.assertIn("habiter",self.ask("habitez的原形"))
        self.assertIn("elles présentent",self.ask("那 elles 呢？",turns=[
            dict(question="présenter的变位",answer="x"),dict(question="那 nous 呢？",answer="y")]))
        self.assertIn("feminine",self.ask("What is the gender of maison?"))
        self.assertIn("cheval",tools.describe("chevaux"))
        self.assertIn("suivre",tools.describe("suis"))
        self.assertIn("être",tools.describe("suis"))

    def test_tenses_and_irregulars(self):
        for prompt,expected in [("prendre的变位","ils prennent"),("finir的简单将来时变位","je finirai"),
                                ("manger的未完成过去时变位","je mangeais"),("conjugate venir","vous venez"),
                                ("conjugate acheter","j’achète"),("conjugue boire au présent","nous buvons")]:
            self.assertIn(expected,self.ask(prompt))
        for prompt in ("aller的复合过去时变位","考我finir的变位","tu prends","否定句变位","habitude","conjugate falloir"):
            self.assertIsNone(tools.verb_request(prompt))
        for extra in (dict(style="guided"),dict(context="Quoted material")):
            self.assertIsNone(tools.reference(tutor.Turn(kind="chat",prompt="venir的变位",**extra)))

    def test_screenshot_and_generated_examples(self):
        data = tutor.Turn(kind="screenshot",prompt="Explain",automatic=True,
                          context="Complétez avec habiter au présent.\nJe ___ à Paris.\nVous ___ à Lyon.")
        self.assertIn("J’habite à Paris.",tutor.screenshot_present(data))
        self.assertEqual(tools.corrected("Tu parle français."),"Tu parles français.")
        self.assertEqual(tools.corrected("Je hais le froid."),"Je hais le froid.")
        with patch("tutor.complete",return_value='{"answer":"OK","example":"Je habite à Lyon."}') as model:
            self.assertIn("J’habite",self.client.post("/tutor/reply",json={
                "kind":"chat","prompt":"Please explain habitez with an example"}).json()["text"])
            body=model.call_args.args[1]
            self.assertIn("habiter",body["messages"][0]["content"])
            self.assertEqual(body["model"],local_model.MODEL)
            self.assertFalse(body["think"])

    @patch("reader.httpx.Client.post",side_effect=AssertionError("unexpected generation"))
    def test_dictionary_popup_and_false_friends(self, model):
        # Use TestClient.request directly so the patched HTTP client only guards Ollama.
        def read(action, text):
            return self.client.request("POST","/reader/"+action,headers={"X-Parleo":"reader"},json={"text":text})
        self.assertIn("habiter", read("morphology","habitez").json()["value"])
        self.assertIn("衣服",read("translation","habit").json()["value"])
        self.assertIn("习惯",read("cards/notes","habitude").json()["zh"])
        self.assertEqual(read("morphology","bonjour vous").json()["value"],"")
        self.assertEqual(self.client.request("POST","/reader/morphology",json={"text":"ami"}).status_code,403)

    def test_grammar_explanations_and_unrelated_prompts(self):
        history = [dict(question="habit的多种形态",answer="habit意为衣服。")]
        for q, expected in [
            ("我写了 Je habite à Paris. 为什么要改？给我两个不同的例句。",("J’habite","撇号","哑音")),
            ("请解释为什么是 ton amie 而不是 ta amie。",("ton amie","阴性单数","元音")),
            ("Explain why je vais au cinéma uses au.",("à + le cinéma","must contract","à l’école")),
        ]:
            reply=self.ask(q,turns=history,detailed=True)
            for phrase in expected:
                self.assertIn(phrase,reply)
            self.assertNotIn("习惯",reply)
        for q in ["J’habite à Paris. 为什么用 à？","为什么 ton amie est ici 用 est？","Pourquoi je vais au cinéma ? Explique aller."]:
            self.assertIsNone(tools.explain_rule(q.lower(),0))
        with tutor.slot:
            self.assertIn("nous prenons",self.ask("prendre的变位"))

    def test_tool_can_check_ambiguous_h(self):
        self.assertEqual(tools.noun("histoire")[1],"l’histoire")
        self.assertEqual(tools.noun("haricot")[1],"le haricot")
        self.assertIsNone(tools.noun("livre"))
        self.assertIsNone(tools.noun("chevaux"))
        self.assertIsNone(tools.verb_request("parler au passé composé"))
        self.assertEqual(tools.corrected("J’habite à Marseille."),"J’habite à Marseille.")
