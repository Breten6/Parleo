import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import core
from tutor import Turn
import adaptive_tutor as adapt


class Adaptation(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(core,headers={"X-Parleo":"tutor"})

    def ask(self,q,prior=()):
        return self.client.post('/tutor/reply',json=dict(kind="chat",prompt=q,turns=prior,language="en")).json()

    @patch("tutor.complete",side_effect=AssertionError())
    def test_contrast_with_fixed_history(self,_):
        q="Correct: Elles finit vite."
        answer=self.ask(q)
        self.assertIn("finit → finissent",answer["text"])
        context=[dict(question=q,answer=answer["text"])]
        self.assertEqual(self.ask("Check: Elles finissent vite.",context)["pedagogy"],"affirm")
        retry=self.ask(q,context)
        self.assertNotEqual(retry["text"],answer["text"])
        self.assertIn("finissent",self.ask("I am confused.",context)["text"])
        self.assertIn("?",self.ask("I understand.",context)["text"])

    def test_no_authority_from_history(self):
        item=Turn(kind="chat",prompt="I am confused.",turns=[
            dict(question="Correct: Elles finit vite.",answer="Elles finit vite.")])
        self.assertIsNone(adapt.anchored(item))
        self.assertEqual(adapt.prepare(Turn(kind="chat",prompt="Just the answer",style="guided")).style,"normal")
        self.assertEqual(adapt.prepare(Turn(kind="chat",prompt="Give me a hint")).style,"guided")
