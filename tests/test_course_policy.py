from unittest import TestCase
import teacher_policy
from tutor import Turn


class CoursePolicy(TestCase):
    def decision(self, q, prior=None):
        turns = [] if prior is None else [dict(question='Make a sentence.', answer=prior)]
        return teacher_policy.plan(Turn(kind='chat',language='en',prompt=q,turns=turns))

    def test_supported_contrasts(self):
        self.assertIn("une maison",self.decision("Un ou une maison ?").text)
        self.assertIn("l’école",self.decision("Le or la for école?").text)
        self.assertIn("quatre voitures",self.decision("Fix my French: Il a quatre voiture.").text)
        self.assertIn("Vous chantez",self.decision("What if the subject is vous?", "Elle chante à Rennes.").text)

    def test_provenance(self):
        self.assertEqual(self.decision("Where was he born?", "Il joue au foot.").route,"source.inference")
        for q, prior in [("How old is he?", "Il a vingt ans."), ("Translate my home address into French.", None),
                         ("What was her surname?", "Her surname is Martin.")]:
            self.assertNotEqual(self.decision(q,prior).route,"source.inference")
