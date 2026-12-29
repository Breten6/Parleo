import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from study import core
import tutor, teacher_policy, french_tools, teaching_checks


class TeacherPolicyTests(unittest.TestCase):
    def send(self,prompt,**opts):
        with TestClient(core,headers={"X-Parleo":"tutor"}) as http, patch.object(tutor,"complete",side_effect=AssertionError("unneeded model")):
            result=http.post('/tutor/reply',json=dict(kind='chat',prompt=prompt,**opts))
            self.assertEqual(result.status_code,200)
            return result.json()

    def test_grounding(self):
        for q in ("What page in the textbook cites Zola?", "课本第九十二页的原文是什么？"):
            self.assertEqual(self.send(q)["policy"],"source.book")
        self.assertEqual(self.send("What was my test score yesterday?")["policy"],"source.personal")
        self.assertEqual(self.send("What is her nationality?",turns=[
            dict(question='Where?',answer='Zoé vit à Athènes.')])["policy"],"source.inference")
        for q in ("How do I say my score in French?", "我今天应该练习多少分钟？", "I have ten minutes"):
            self.assertIsNone(teacher_policy.missing_source(tutor.Turn(kind='chat',prompt=q)))
        item=tutor.Turn(kind='chat',prompt='Which page in my textbook?',context='p. 88')
        self.assertIsNone(teacher_policy.missing_source(item))

    def test_morphology(self):
        for q,answer in (("Is forêt masculine?","la forêt"),("poire 是阳性吗","la poire"),
                         ("genre de crayon","le crayon"),("conjugate payer with nous","nous payons"),
                         ("venir au futur simple avec ils","ils viendront")):
            self.assertIn(answer,self.send(q)['text'])
        self.assertIn('elles partaient',self.send("What about elles?",turns=[
            dict(question='partir in the imperfect',answer='je partais')])['text'])
        for q in ('conjugate rester and aller','give a sentence with jouer','venir au passé composé','tu te lèves'):
            self.assertIsNone(french_tools.parse_inflection(q))
        self.assertIsNone(french_tools.inflection_followup(tutor.Turn(kind='chat',prompt='And vous?',turns=[
            dict(question='venir conjugation',answer='ils viennent'),dict(question='la carte',answer='A map.')])))

    def test_repair(self):
        for q,answer in [('Correct: Nous veut du café.','Nous voulons du café.'),('Corrige : Elles lit vite.','Elles lisent vite.'),('改错：Je écoute.','J’écoute.')]:
            self.assertIn(answer,self.send(q)['text'])
        for q in ('Je vais à Rome.', 'Fix: Vous travaillez ici.', 'Fix: Il écrit demain.'):
            self.assertIsNone(teacher_policy.agreement_repair(tutor.Turn(kind='chat',prompt=q)))
        with self.assertRaises(teaching_checks.Rejected):
            teacher_policy.validate_answer(tutor.Turn(kind='chat',prompt='My grade?'),'You scored 89 points.')

    def test_number_and_articles(self):
        for q,expected in (("What is the plural of bateau?", "bateaux"),
                           ("animal的复数", "animaux"),
                           ("Why le héros or l’héros?", "aspirated h"),
                           ("Pourquoi l’hôtel ?", "silent h"),
                           ("为什么是 ton université？", "阴性"),
                           ("Why je n’ai pas de stylo?", "negation")):
            self.assertIn(expected, self.send(q)["text"])
        for q in ("why plural of animal", "the plural of place and orange", "translate le héros"):
            self.assertIsNone(french_tools.spelling_reference(q, 1))

    def test_constrained_followups(self):
        def change(q,source):
            return self.send(q,turns=[dict(question="One French sentence.",answer=source)])["text"]
        self.assertEqual(change("Use the negative instead.","J’aime la ville."),"Je n’aime pas la ville.")
        self.assertEqual(change("Now ask it as a question.","Elle travaille ici."),"Est-ce qu’elle travaille ici ?")
        self.assertEqual(change("换成 vous。","Il adore la mer."),"Vous adorez la mer.")
        self.assertIn("au parc",self.send("Is à le parc correct?")["text"])
        self.assertIn("next word",self.send("Why ma jeune amie but mon ancienne amie?")["text"])
        self.assertIn("a regardé",self.send("Corrige : Il regarde la série hier.")["text"])
        for text in ("Ils sont grands.","Nous avons fini.","Tu parles et il écoute.","Il lit son livre."):
            item=tutor.Turn(kind="chat",prompt="换成 vous。",turns=[dict(question="Example",answer=text)])
            self.assertIsNone(teacher_policy.transform(item))
