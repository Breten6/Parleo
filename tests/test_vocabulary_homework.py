import json
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from study import core
from tutor import Turn
from vocabulary_homework import parse

PROMPT = "背诵并抄写方位介词« sur » « sous » « devant » « derrière » « dans » « près de » ，任选2个造句"


class VocabularyHomeworkTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(core, headers={"X-Parleo": "tutor"})

    def answer(self, prompt, **kwargs):
        response = self.client.post("/tutor/reply", json=dict(kind="homework", prompt=prompt, **kwargs))
        self.assertEqual(response.status_code, 200)
        return response.json()

    @patch("tutor.complete", side_effect=AssertionError("No model for reviewed terms"))
    def test_assignment_preserves_order_and_copyable_answer(self, _):
        result = self.answer(PROMPT)
        self.assertEqual([row[0] for row in result["drill"]], ["sur", "sous", "devant", "derrière", "dans", "près de"])
        self.assertEqual(result["ipa"], ["/syʁ/", "/su/", "/də.vɑ̃/", "/dɛ.ʁjɛʁ/", "/dɑ̃/", "/pʁɛ də/"])
        sheet = result["sheet"]
        self.assertEqual(sheet["english"], ["on", "under", "in front of", "behind", "in", "near"])
        self.assertEqual([x["term"] for x in sheet["examples"]], ["sur", "sous"])
        self.assertIn("| près de | /pʁɛ də/ | 在……附近 | near |", result["text"])
        self.assertIn("Mon livre est sur la table.\n我的书在桌子上。", result["text"])
        self.assertIn("Mon chat est sous le lit.\n我的猫在床下面。", result["text"])

    def test_other_groups_and_counts(self):
        result = self.answer("背诵三个单词：livre、cahier、stylo，任选两个造句。")
        self.assertEqual([x["term"] for x in result["sheet"]["examples"]], ["livre", "cahier"])
        self.assertNotIn("方位", result["text"])
        result = self.answer("抄写“près de”、“à côté de”和“près de”，各造一句")
        self.assertEqual(len(result["sheet"]["examples"]), 2)
        self.assertEqual(len(self.answer("抄写 sur、sous、devant，任选2个各造一句")["sheet"]["examples"]), 2)
        self.assertEqual(self.answer("背诵 « sur » « sous »")["sheet"]["examples"], [])
        result = self.answer('Copy "chien", "livre", "cahier". Write two sentences.', language="en")
        self.assertEqual(len(result["sheet"]["examples"]), 2)
        self.assertEqual(result["sheet"]["headers"][1], "IPA")

    def test_distinct_terms_only(self):
        result = self.answer("抄写« sur » « SUR » « sous »，任选三个造句")
        self.assertIn("只有 2 个不同的词", result["text"])
        self.assertNotIn("sheet", result)

    def test_leave_other_tools_alone(self):
        for prompt in ["朗读« sur » « sous »", "请抄写教材第31页的词表", "怎么用 sur 和 sous 造句？",
                       "背诵« Je suis Paul. » « Tu es Léa. »", "抄写 « sur » sous « dans »", "写句子：«我喜欢阅读»"]:
            with self.subTest(prompt):
                self.assertIsNone(parse(Turn(kind="chat", prompt=prompt)))
        for kind in ("role", "dialogue", "screenshot", "supplement"):
            self.assertIsNone(parse(Turn(kind=kind, prompt=PROMPT)))
        self.assertIsNone(parse(Turn(kind="homework", prompt=PROMPT, style="guided")))

    @patch("vocabulary_homework.ipa_engine.transcribe", return_value="velo")
    @patch("tutor.complete")
    def test_model_cannot_override_ipa_or_mix_translation_into_speech(self, complete, _):
        complete.return_value = json.dumps({"rows": [
            dict(word="vélo", en="bicycle", zh="自行车", fr="Voici mon vélo. (这是我的自行车。)",
                 translation="这是我的自行车。", ipa="bad"),
        ]})
        result = self.answer("抄写 « vélo » « devant »，各造一句")
        self.assertEqual(result["ipa"], ["/velo/", "/də.vɑ̃/"])
        self.assertEqual(result["sheet"]["examples"][0]["fr"], "Voici mon vélo.")
        self.assertEqual(result["sheet"]["note"], "")
        self.assertEqual(complete.call_count, 1)

    @patch("vocabulary_homework.ipa_engine.transcribe", return_value="velo")
    @patch("tutor.complete")
    def test_no_unrelated_example_or_unrequested_term(self, complete, _):
        complete.return_value = json.dumps({"rows": [
            dict(word="vélo", en="bicycle", zh="自行车", fr="Voici mon sac.", translation="这是我的包。"),
            dict(word="sac", en="bag", zh="包", fr="", translation=""),
        ]})
        result = self.answer("抄写 « vélo » « devant »，各造一句")
        self.assertEqual(result["sheet"]["english"], ["bicycle", "in front of"])
        self.assertEqual([x["term"] for x in result["sheet"]["examples"]], ["devant"])
        self.assertNotIn("sac", result["text"])
        self.assertTrue(result["sheet"]["note"])

    @patch("vocabulary_homework.ipa_engine.transcribe", return_value="velo")
    @patch("tutor.complete")
    def test_unverified_source_claim_cannot_enter_sheet(self, complete, _):
        complete.return_value = json.dumps({"rows": [
            dict(word="vélo", en="bicycle", zh="自行车", fr="Voici mon vélo.", translation="教材第9页的原句"),
        ]})
        result = self.answer("抄写 « vélo » « devant »，各造一句")
        self.assertNotIn("教材第9页", result["text"])
        self.assertTrue(result["sheet"]["note"])

    @patch("vocabulary_homework.ipa_engine.transcribe", side_effect=ValueError())
    @patch("tutor.complete", side_effect=httpx.ConnectError("offline"))
    def test_offline_keeps_reference_rows(self, *_):
        result = self.answer("背诵 « sur » « parapluie »，各造一句")
        self.assertEqual(result["ipa"], ["/syʁ/", "—"])
        self.assertEqual(len(result["sheet"]["examples"]), 1)
        self.assertTrue(result["sheet"]["note"])
