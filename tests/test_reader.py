import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from study import core as app


class ReaderTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app, headers={"X-Parleo": "reader"})

    def test_rejects_invalid_content_and_voice_commands(self):
        for text in (" ", "中文", "Bonjour [[rate 300]]", "a" * 501):
            self.assertEqual(self.client.post("/reader/speech", json={"text": text}).status_code, 422)
        self.assertEqual(self.client.post("/reader/speech", json={"text": "Oui", "rate": 50}).status_code, 422)
        self.assertEqual(TestClient(app).post("/reader/ipa", json={"text": "Oui"}).status_code, 403)

    @patch("reader.translate", side_effect=httpx.ConnectError("offline"))
    def test_offline_translation_does_not_block_ipa(self, translate):
        data = {"text": "Vous êtes Madame Falco ?"}
        self.assertEqual(self.client.post("/reader/translation", json=data).status_code, 503)
        result = self.client.post("/reader/ipa", json=data)
        self.assertIn("vuz ɛt", result.json()["value"])

    @patch("reader.render", side_effect=OSError())
    def test_missing_voice(self, render):
        self.assertEqual(self.client.post("/reader/speech", json={"text": "Bonjour"}).status_code, 503)
