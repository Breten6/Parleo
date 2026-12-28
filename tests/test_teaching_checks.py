import json
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient

import teaching_checks as checks
from study import core
from tutor import Turn


class TeachingChecks(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(core,headers={"X-Parleo":"tutor"})

    def send(self,q,turns=(),**kw):
        r=self.client.post("/tutor/reply",json=dict(kind="chat",prompt=q,detailed=True,turns=turns,**kw))
        self.assertEqual(r.status_code,200,r.text)
        return r.json()["text"]

    def test_independent_morphology_and_parse_checks(self):
        for text in ["Nous mange des poires.", "Il est partie.", "Je suis 12 ans.", "Tu aimes une vélo.", "中文", "We eat bread."]:
            with self.subTest(text=text),self.assertRaises(checks.Rejected):
                checks.example(text)
        self.assertEqual(checks.example("Je habite à Nantes."),"J’habite à Nantes.")

    @patch("tutor.complete")
    def test_preserve_clause_across_edits(self,model):
        turns=[dict(question="Make an example",answer="Je regarde le match.")]
        for q,expected in [("主语改成 vous","Vous regardez le match."),("变成否定句","Vous ne regardez pas le match."),
                           ("用 est-ce que 改成疑问句","Est-ce que vous ne regardez pas le match ?")]:
            actual=self.send(q,turns)
            self.assertEqual(actual,expected)
            turns.append(dict(question=q,answer=actual))
        self.assertEqual(self.send("Make it negative",[dict(question="Example",answer="J’ai une voiture.")]),"Je n’ai pas de voiture.")
        self.assertIn("parler",self.send("Nous parlons 的动词词尾为什么是 ons？"))
        model.assert_not_called()

    def test_age_sensation_and_ligature(self):
        for line in ["Je suis faim.", "Il est dix-neuf ans.", "Tu es quatre-vingt-un ans."]:
            with self.assertRaises(checks.Rejected):
                checks.example(line)
        self.assertEqual(checks.example("J’ai deux soeurs."),"J’ai deux sœurs.")
        self.assertEqual(checks.example("Je suis un enfant de cinq ans."),"Je suis un enfant de cinq ans.")
        with self.assertRaises(checks.Rejected):
            checks.claims("**Maison** is a masculine noun.")

    def test_no_implicit_selection(self):
        for answer in ("Il lit. Elle écrit.","J’aime lire.\nTu chantes.","Je suis prête.","Je parle à ma tante."):
            self.assertIsNone(checks.edit(Turn(kind="chat",prompt="改成 nous",turns=[dict(question="Example",answer=answer)])))

    @patch("tutor.complete")
    def test_check_bad_explanation_and_retry_once(self,model):
        model.side_effect=[json.dumps(dict(answer="Maison is masculine.",example="Une maison.")),
                           json.dumps(dict(answer="Maison is feminine.",example="La maison est grande."))]
        self.assertIn("feminine",self.send("Explain maison in English."))
        self.assertIn("grammatical gender",str(model.call_args.args[1]["messages"]))

    @patch("tutor.complete")
    def test_fail_closed_with_no_citation(self,model):
        model.return_value=json.dumps(dict(answer="Nous parle français."))
        self.assertIn("没能核实",self.send("写一句法语说我们讲法语。"))
        self.assertEqual(model.call_count,2)
        model.return_value=json.dumps(dict(answer="The fare is 17 euros."))
        self.assertIn("verify",self.send("« Billets disponibles » What is the fare?"))
