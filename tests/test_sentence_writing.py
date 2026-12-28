import json
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

import sentence_writing
import tutor
from study import core


class SentenceWritingTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(core, headers={"X-Parleo": "tutor"})

    def ask(self, prompt, turns=()):
        return self.client.post("/tutor/reply", json=dict(
            kind="homework", language="zh-CN", detailed=True, prompt=prompt, turns=turns))

    @patch("tutor.complete")
    def test_multiple_requests_override_the_two_example_template(self, model):
        first = "写句子：« 我喜欢阅读» « 我喜欢舞蹈» 拍照"
        second = "就最简单的« 我喜欢阅读» « 我喜欢舞蹈» « 我喜欢拍照»"
        old = dict(question=first, answer="1. J’aime lire le soir.\n2. J’aime la danse classique.")
        expected = "1. J’aime lire.\n2. J’aime la danse.\n3. J’aime prendre des photos."
        for prompt, turns in [(first, []), (second, [old]), ("再简单一点", [old])]:
            self.assertEqual(self.ask(prompt, turns).json(), {"text": expected})
        self.assertEqual(self.ask("写句子：我喜欢跳舞").json()["text"], "J’aime danser.")
        model.assert_not_called()

    @patch("tutor.complete", return_value='{"fr3":"Il aime le café.","fr1":"Je vis à Paris."}')
    def test_unfamiliar_sentences_keep_positions_and_do_not_inherit_answers(self, model):
        old = dict(question="autre", answer="Le chat dort.")
        response = self.ask('翻译成法语：「我住在巴黎」「我喜欢阅读」「他喜欢咖啡」「我喜欢跳舞」', [old])
        self.assertEqual(response.json()["text"].splitlines(),
                         ["1. Je vis à Paris.", "2. J’aime lire.", "3. Il aime le café.", "4. J’aime danser."])
        body = model.call_args.args[1]
        self.assertEqual(body["format"]["required"], ["fr1", "fr3"])
        self.assertNotIn("Le chat dort", str(body))
        self.assertEqual(json.loads(body["messages"][-1]["content"]), {"fr1":"我住在巴黎","fr3":"他喜欢咖啡"})

    @patch("tutor.complete")
    def test_retry_incomplete_and_block_repeated_translations(self, model):
        question = "逐句翻译：我爱猫，我爱狗"
        model.side_effect = ['{"fr1":"Bonjour."}', '{"fr1":"J’aime les chats.","fr2":"J’aime les chiens."}']
        self.assertEqual(self.ask(question).status_code, 200)
        self.assertEqual(model.call_count, 2)
        model.side_effect = ['{"fr1":"Bonjour.","fr2":"Bonjour !"}'] * 2
        self.assertEqual(self.ask(question).status_code, 409)
        self.assertEqual(model.call_count, 4)
        model.side_effect = ['{"fr1":"Oui.","fr2":"Oui."}']
        self.assertEqual(self.ask("逐句翻译：是的，是的").status_code, 200)

    def test_other_tasks_stay_out_of_translation(self):
        for prompt, kwargs in [
                ("翻译 Bonjour", {}), ("写句子：我喜欢阅读", {"style":"guided"}),
                ("写句子：我喜欢跳舞", {"context":"Reference"}),
                ("简单一点，我不懂", {}), ("翻译成英语：我喜欢阅读", {}),
                ("解释为什么这里用 aimer", {}), ("写句子：我喜欢阅读", {"kind":"screenshot"})]:
            turn = tutor.Turn(prompt=prompt, **{"kind":"chat", **kwargs})
            self.assertEqual(sentence_writing.sources(turn), [], prompt)
