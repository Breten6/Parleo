import json
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

import chat_quality
import tutor
from study import core


class ChatQualityTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(core, headers={"X-Parleo": "tutor"})
        self.topic = dict(question="解释 pourquoi 和 parce que 的区别",
                          answer="提问用 pourquoi，回答用 parce que。\nPourquoi tu pars ? Parce que je suis fatigué.")
        self.unrelated = dict(question="解释 mon 和 ma 的区别", answer="Old unrelated answer about maison.")

    def ask(self, prompt, turns=(), **kwargs):
        return self.client.post("/tutor/reply", json=dict(kind="chat", prompt=prompt, turns=turns, **kwargs))

    def test_topic_boundaries_keep_a_real_followup(self):
        turns = [self.unrelated, self.topic]
        for q in ["What does demain mean?", "partir的用法", "finir是什么意思", "Explain avec", "habiter"]:
            self.assertFalse(chat_quality.relevant_turns(tutor.Turn(kind="chat", prompt=q, turns=turns)), q)
        for q in ["Why?", "它的用法呢？", "为什么？", "Explain this", "再详细一点", "那第二句呢？"]:
            kept = chat_quality.relevant_turns(tutor.Turn(kind="chat", prompt=q, turns=turns))
            self.assertEqual([t.question for t in kept], [self.topic["question"]], q)

    def test_identical_stems_and_intentional_repetition(self):
        entry = tutor.Turn(kind="chat", prompt="再举个例子", turns=[self.topic])
        self.assertFalse(chat_quality.repeated(entry, "1. Je vais à Paris.\n2. Je vais à Lyon."))
        self.assertTrue(chat_quality.repeated(entry, "1. Je vais à Paris.\n2. Je vais à Paris !"))
        self.assertTrue(chat_quality.repeated(entry, "Il fait beau aujourd’hui. Il fait beau aujourd'hui !"))
        self.assertTrue(chat_quality.repeated(entry, "Bonjour !\nBonjour."))
        entry.prompt = "原样重复一遍"
        self.assertFalse(chat_quality.repeated(entry, self.topic["answer"]))

    @patch("tutor.complete")
    def test_stale_draft_repaired_once_without_old_answer(self, model):
        copied = json.dumps({"answer":"提问用 pourquoi，回答用 parce que。", "example":"Pourquoi tu pars ? Parce que je suis fatigué."})
        model.side_effect = [copied, json.dumps({"answer":"Demain means tomorrow.", "example":"À demain !"})]
        res = self.ask("Explain demain", [self.topic])
        self.assertEqual(res.json()["text"], "Demain means tomorrow.\nÀ demain !")
        self.assertEqual(model.call_count, 2)
        for call in model.call_args_list:
            self.assertNotIn("pourquoi", str(call.args[1]["messages"]))
        self.assertIn("previous draft", model.call_args.args[1]["messages"][0]["content"])

    @patch("tutor.complete")
    def test_double_duplicate_is_blocked_and_releases_model_slot(self, model):
        model.return_value = json.dumps({"answer":"Une tasse de café, s’il vous plaît.",
                                         "example":"Une tasse de café, s'il vous plaît."})
        res = self.ask("Explain tasse")
        self.assertEqual(res.status_code, 409)
        self.assertNotIn("text", res.json())
        self.assertEqual(model.call_count, 2)
        model.return_value = '{"answer":"Coffee.","example":"Un café."}'
        self.assertEqual(self.ask("Explain café").status_code, 200)

    @patch("tutor.complete")
    def test_another_example_twice_keeps_topic_and_changes_example(self, model):
        first = dict(question="再举个例子", answer="Pourquoi tu ris ? Parce que je suis heureux.\n你为什么笑？因为我很高兴。")
        model.side_effect = [
            json.dumps(dict(example=first["answer"].splitlines()[0], meaning="为什么笑？")),
            json.dumps(dict(example="Pourquoi tu lis ? Parce que j’aime lire.", meaning="你为什么读书？因为我爱阅读。"))]
        res = self.ask(first["question"], [self.unrelated, self.topic, first], language="zh-CN", detailed=True)
        self.assertIn("Pourquoi tu lis", res.json()["text"])
        self.assertEqual(model.call_count, 2)
        body = model.call_args.args[1]
        self.assertIn("pourquoi 和 parce que", str(body["messages"]))
        self.assertIn("Pourquoi tu ris", str(body["messages"]))
        self.assertNotIn("maison", str(body["messages"]))

    def test_changed_preamble_cannot_disguise_a_copied_lesson(self):
        answer = "A useful rule.\n1. Je cherche mon stylo.\n2. Ma voiture est rouge."
        item = tutor.Turn(kind="chat", prompt="Explain a new topic",
                          turns=[dict(question="Explain mon",answer=answer)])
        self.assertTrue(chat_quality.repeated(item, answer.replace("A useful rule.", "New answer.")))
        self.assertTrue(chat_quality.resembles("a"+"0123456789"*8,"b"+"0123456789"*8))

    @patch("tutor.complete")
    def test_verified_answer_is_still_available(self, model):
        question = "Quelle est ton adresse ?"
        answer = self.ask(question, detailed=True).json()["text"]
        repeated = self.ask(question, [dict(question=question,answer=answer)], detailed=True)
        self.assertEqual(repeated.json()["text"], answer)
        model.assert_not_called()

    @patch("tutor.complete")
    def test_incomplete_generation_gets_one_fresh_attempt(self, model):
        model.side_effect = [tutor.IncompleteDraft("length"), '{"answer":"Tomorrow.","example":"À demain !"}']
        response = self.ask("Explain demain")
        self.assertEqual(response.json()["text"], "Tomorrow.\nÀ demain !")
        self.assertEqual(model.call_count, 2)
        model.side_effect = [tutor.IncompleteDraft("length")] * 2
        self.assertEqual(self.ask("Explain demain").status_code, 503)
        self.assertEqual(model.call_count, 4)
