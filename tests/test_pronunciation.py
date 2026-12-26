from dataclasses import replace
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from pronunciation import LICENSE, Recording, PronunciationTool, evaluate

with patch.dict("os.environ", PARLEO_PROVIDER="mock", PARLEO_WIKIMEDIA_USER_AGENT=""):
    from api import create_app


SAMPLE = Recording("chat", "Test", region="FR", artist="Test", reviewed_sense="cat",
                   license_name="CC BY 4.0", license_url=LICENSE,
                   audio="https://upload.wikimedia.org/wikipedia/commons/a/ab/LL-Q150_(fra)-Test-chat.wav")


class PronunciationTests(unittest.TestCase):
    def test_local_sort_and_short_circuit(self):
        tool = PronunciationTool([replace(SAMPLE, region="CA"), SAMPLE], "Test",
                                 httpx.MockTransport(lambda _: self.fail("Unexpected network")))
        result = tool("CHAT", "cat")
        self.assertTrue(result["simulated"])
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["candidates"][0]["region"], "FR")
        self.assertTrue(result["candidates"][0]["audio_url"])

    def test_fail_closed(self):
        for change, reason in [
            (dict(lang="en"), "wrong_language"), (dict(word="un chat"), "wrong_word"),
            (dict(word="chats"), "wrong_word"), (dict(region=None), "region_unverified"),
            (dict(artist=""), "missing_credit"), (dict(license_name="CC BY-NC"), "license_unverified"),
            (dict(license_url=""), "license_unverified"), (dict(reviewed_sense="chat room"), "sense_or_audio_unverified"),
            (dict(audio=SAMPLE.audio.replace("upload.", "fake.")), "source_unverified"),
            (dict(audio=SAMPLE.audio.replace("chat.wav", "chatte.wav")), "source_unverified")
        ]:
            with self.subTest(change=change):
                row = evaluate(replace(SAMPLE, **change), "chat", "cat")
                self.assertIn(reason, row["reasons"])
                self.assertFalse(row["playback_allowed"])
                self.assertIsNone(row["audio_url"])

    def test_french_section_and_metadata(self):
        def handler(request):
            params = request.url.params
            if params["action"] == "parse":
                text = """== {{langue|en}} ==
|audio=LL-Q150 (fra)-Wrong-chat.wav|
== {{langue|fr}} ==
|audio=LL-Q150 (fra)-Test-chat.wav|
|audio=LL-Q150 (fra)-Other-un chat.wav|
"""
                return httpx.Response(200, json={"parse":{"wikitext":text}})
            self.assertEqual(params["titles"].split("|"), ["File:LL-Q150 (fra)-Yug-chat.wav", SAMPLE.title])
            meta = {"Artist":{"value":"<b>Test</b>"}, "LicenseShortName":{"value":"CC BY 4.0"},
                    "LicenseUrl":{"value":LICENSE}}
            info = dict(url=SAMPLE.audio, mediatype="AUDIO", extmetadata=meta)
            return httpx.Response(200, json={"query":{"pages":[dict(title=SAMPLE.title, imageinfo=[info])]}})
        result = PronunciationTool(user_agent="Test", transport=httpx.MockTransport(handler))("chat")
        self.assertEqual(result["status"], "needs_review")
        self.assertTrue(result["simulated"])
        self.assertIn("license_unverified", result["candidates"][0]["reasons"])
        self.assertEqual(result["candidates"][1]["artist"], "Test")
        self.assertEqual(result["candidates"][1]["license_url"], LICENSE)
        self.assertIsNone(result["candidates"][1]["audio_url"])

    def test_failure_is_not_missing(self):
        tool = PronunciationTool(user_agent="Test", transport=httpx.MockTransport(
            lambda _: httpx.Response(429)))
        self.assertEqual(tool("pain")["status"], "unavailable")
        self.assertEqual(tool("chat")["error"], "lookup_failed")

    @patch.dict("os.environ", PARLEO_PROVIDER="mock", PARLEO_WIKIMEDIA_USER_AGENT="")
    def test_offline_api(self):
        with TestClient(create_app()) as client:
            def lookup(word, lang="fr"):
                return client.get("/v1/pronunciations", params=dict(word=word, lang=lang))
            for word in ("jeudi", "chat"):
                result = lookup(word).json()
                self.assertEqual(result["status"], "needs_review")
                self.assertIn(word + ".wav", result["candidates"][0]["page_url"])
                self.assertIsNone(result["candidates"][0]["audio_url"])
            for word in ("journal", "pain", "main", "train", "face", "attention", "jeune", "jeûne", "nœud"):
                result = lookup(word).json()
                self.assertEqual(result["word"], word)
                self.assertEqual(result["status"], "missing")
                self.assertEqual(result["candidates"], [])
            self.assertEqual(lookup("un chat").status_code, 422)
            self.assertEqual(lookup("chat", "en").status_code, 422)
