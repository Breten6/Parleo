import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient

import inflection_audit as audit
from study import core
from teaching_checks import Rejected


class ClaimChecks(unittest.TestCase):
    def test_false_reasons(self):
        for draft in (
            "Vous liriez. Liriez is the simple future of lire.",
            "Elle pouvait. « pouvait » est le présent de pouvoir.",
            "Je partirai. partirai 是未完成过去时。",
            "Nous savons. Savons is the first person singular.",
            "Tu attendais. Attendais is the imperfect of entendre.",
            "Ils feront. Feront 是第二人称复数。",
            "Je vais sortir. « vais » est conjugué à l’imparfait.",
        ):
            with self.subTest(draft=draft), self.assertRaises(Rejected):
                audit.validate(draft)

    def test_ambiguous_negative_and_compound(self):
        for valid in (
            "Parlions is the present subjunctive of parler.",
            "Parlions is the imperfect of parler.",
            "Je vais sortir is the near future. Vais is the present of aller.",
            "« veux » is not the simple future.",
            "Is it true that voyais is the simple future?",
            "Voudriez est au conditionnel présent.",
            "I wonder whether savais is the present.",
            "Écoutais is second person singular.",
            "Lisons 是第一人称复数。",
        ):
            with self.subTest(valid=valid):
                audit.validate(valid)

    def test_retry_and_abstention(self):
        bad = dict(text="Tu viendras. Viendras is the imperfect of venir.")
        good = dict(text="Tu viendras. Viendras is the simple future of venir.")
        with TestClient(core, headers={"X-Parleo": "tutor"}) as client:
            for second in (good, bad):
                with patch("tutor.teach", side_effect=[bad, second]) as call:
                    res = client.post("/tutor/reply", json=dict(
                        kind="chat", prompt="Explain the time reference in my message about visiting a town."))
                    self.assertEqual(res.status_code, 200)
                    self.assertEqual(call.call_count, 2)
                    self.assertIn("viendras", call.call_args.kwargs["reason"])
                    self.assertNotIn("imperfect", res.json()["text"])
                    self.assertEqual(res.json()["text"] == good["text"], second == good)
