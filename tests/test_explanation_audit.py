import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient

import correction_review as review
import reason_model
import teaching_checks as checks
import teacher_policy
import tutor
from study import core


def question(prompt, **fields):
    return tutor.Turn(kind="chat",prompt=prompt,detailed=True,**fields)


class ExplanationTests(unittest.TestCase):
    def test_morphology_and_reasons(self):
        for prompt,answer,reason in [
                ("Fix: Je veux trois journal.", "Je veux trois journaux.", "plural"),
                ("Fix: Ils sort ce matin.", "Ils sortent ce matin.", "third person plural"),
                ("Corrige : Vous disez bonjour.", "Vous dites bonjour.", "dire"),
                ("Correct and explain: Tu habite ici.", "Tu habites ici.", "second person"),
                ("Correct: Je entends la pluie.", "J’entends la pluie.", "stays the same"),
                ("Corrige : Je suis trente-trois ans.", "J’ai trente-trois ans.", "age"),
                ("Corrige : Le histoire est courte.", "L’histoire est courte.", "silent h"),
                ("Is « la honte » correct?", "la honte.", "aspirated h"),
                ("Can I say « ta ancienne amie »?", "ton ancienne amie.", "ancienne"),
                ("Is « ta jolie école » correct?", "ta jolie école.", "jolie"),
                ("Correct: Il conduit un voiture.", "Il conduit une voiture.", "feminine"),
                ("Fix: Sa cousin arrive.", "Son cousin arrive.", "same owner"),
                ("Correct: Il porte deux manteaux.", "Il porte deux manteaux.", "manteau"),
                ("Why is « trois choix » wrong?", "trois choix.", "same spelling")]:
            with self.subTest(prompt=prompt):
                proof=review.direct(prompt)
                self.assertIsNotNone(proof)
                self.assertEqual(proof.answer,answer)
                self.assertIn(reason,proof.reasons[1])
                for text in proof.reasons:
                    self.assertTrue(text.strip())

    def test_linguistic_quality(self):
        for prompt in ["Corrige : Nous écoute le guide.", "Corrige : Je suis vingt ans."]:
            proof=review.direct(prompt)
            self.assertNotRegex(proof.render(2),r"\\bde [aeioué]")
        for word in ("genou","joujou","hibou"):
            proof=review.direct("Fix: trois "+word)
            self.assertIn("rare",proof.render(2))
            self.assertIn("un x",proof.render(2))

    def test_boundaries(self):
        for prompt in ["Correct: Elle la porte.", "Fix: Il aime deux beaux chevaux.",
                       "Fix: Je regarde le livre.", "Correct: Les gens sont ici.",
                       "Translate « Tu chantes »", "Explain the difference between « son » and « sa ».",
                       "Is « ma maison » or « ta maison » correct?", "Translate only: I am six years old.",
                       "Fix: Tu parle mal et il danse.", "Fix: Hier nous va à Lyon.",
                       "Correct: Elle est une danseuse et il chante.", "Correct: Elle cherche deux amis hier.",
                       "Correct: J’habite ici.", "Fix: Il a deux œil.", "Correct: J'aime le jazz. Explain the history."]:
            with self.subTest(prompt=prompt):
                self.assertIsNone(review.direct(prompt))
        for fields in [dict(style="guided"),dict(context="Passage"),dict(strict=True),dict(practice="drill")]:
            self.assertIsNone(review.review(question("Fix: Nous danse bien.",**fields)))

    @patch("tutor.complete",side_effect=AssertionError("Unexpected inference"))
    def test_one_verified_turn_only(self, model):
        prior=dict(question="请改错：Nous ouvre la porte.",answer="Nous ouvrons la porte.")
        with TestClient(core,headers={"X-Parleo":"tutor"}) as client:
            reply=client.post("/tutor/reply",json=dict(kind="chat",language="zh-CN",prompt="为什么？",turns=[prior]))
            self.assertIn("第一人称复数",reply.json()["text"])
            self.assertIn("ouvrir",reply.json()["text"])
        for changed in [dict(prior,answer="Nous fermons la porte."),dict(question="Bonjour",answer="Salut !")]:
            self.assertIsNone(review.review(question("Why?",turns=[prior,changed])))
        self.assertIsNone(review.review(question("Why this new word?",turns=[prior])))
        model.assert_not_called()

    def test_transformation(self):
        prompt=question("变为第三人称复数 elles。",turns=[dict(question="Write a sentence",answer="Il boit du thé.")])
        self.assertEqual(teacher_policy.plan(prompt).text,"Elles boivent du thé.")

    def test_correct_result_false_reason(self):
        for q,draft in [
                ("Correct: Tu dort trop.","Tu dors trop. With tu use dort."),
                ("Fix: Ils sort ce matin.","Ils sortent ce matin. Add s to the verb with ils."),
                ("改错：Elles fait du sport.","Elles font du sport. 第三人称复数的动词加 s。"),
                ("Correct: Ma école est grande.","Mon école est grande. The noun becomes masculine."),
                ("Correct: Je entre ici.","J’entre ici. Change the conjugation."),
                ("Correct: Elle est six ans.","Elle a six ans. Use être for age.")]:
            with self.subTest(q=q),self.assertRaises(checks.Rejected):
                teacher_policy.validate_answer(question(q),draft)
        teacher_policy.validate_answer(question("Fix: Ils sort."),"Ils sortent. Do not add s to the verb.")
        teacher_policy.validate_answer(question("Translate into Chinese: With tu use dort."),"With tu use dort.")

    def test_classifier_can_only_raise_a_concern(self):
        q=question("Can you explain my error in « Nous va à Lyon »?")
        with patch.object(reason_model,"predict",return_value=("number",.96)):
            with self.assertRaises(checks.Rejected):
                teacher_policy.validate_answer(q,"Nous allons à Lyon. Put the noun in the plural.")
        with patch.object(reason_model,"predict",return_value=("number",.3)):
            teacher_policy.validate_answer(q,"Nous allons à Lyon. Match the verb to nous.")
        with patch.object(reason_model,"predict",return_value=("verb",1)):
            with self.assertRaises(checks.Rejected):
                teacher_policy.validate_answer(q,"Nous allons à Lyon. With nous use va.")

    def test_informal_and_changed_topic(self):
        for prompt in ("Can you explain my error in « Nous lit »?", "Could you check « Nous lit »?"):
            self.assertIn("Nous lisons.",teacher_policy.plan(question(prompt)).text)
        for prompt in ("Fix « Tu chante » and give an example.", "Please translate « Il court » into English.",
                       "Don't fix it, just translate « Il fait froid ».", "« Je danse » 改成过去时，解释为什么。"):
            self.assertIsNone(review.direct(prompt))
        prior=[dict(question="Fix: Ta école est là.",answer="Ton école est là.")]
        self.assertIsNone(review.review(question("Is chaise masculine?",turns=prior)))
        self.assertIsNotNone(review.review(question("Is that masculine?",turns=prior)))
        self.assertIsNone(review.review(question("Is that masculine?",turns=[dict(prior[0],answer="Mon école est là.")])))

    @patch("tutor.teach")
    def test_revise_once_then_abstain(self,teach):
        teach.return_value=dict(text="Nous lisons. With nous use lit.")
        with TestClient(core,headers={"X-Parleo":"tutor"}) as client:
            r=client.post("/tutor/reply",json=dict(kind="chat",language="en",
                prompt="Can you explain my error in « Nous lit » and give another example?",detailed=True))
            self.assertEqual(r.json()["text"],checks.uncertain("English")["text"])
            self.assertEqual(teach.call_count,2)
            self.assertTrue(teach.call_args.kwargs["revision"])
