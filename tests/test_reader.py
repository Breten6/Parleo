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

    def test_card_notes_access_and_limits(self):
        path = "/reader/cards/notes"
        self.assertEqual(TestClient(app).post(path,json={"text":"pomme"}).status_code,403)
        self.assertEqual(self.client.post(path,json={"text":"a"*101}).status_code,422)

    @patch("reader.httpx.Client.post")
    def test_bilingual_local_notes_and_cache(self, post):
        import reader
        reader.word_notes.cache_clear()
        self.addCleanup(reader.word_notes.cache_clear)
        data = {"en":"house","zh":"房子","example":"La maison est grande."}
        post.return_value.raise_for_status.return_value.json.return_value = {
            "message":{"content":reader.json.dumps(data)}}
        for _ in range(2):
            result=self.client.post("/reader/cards/notes",json={"text":"maison"})
            self.assertEqual(result.json(),data)
        self.assertEqual(post.call_count,1)

    @patch("reader.word_notes",side_effect=ValueError())
    def test_notes_error_does_not_block_ipa(self, notes):
        self.assertEqual(self.client.post("/reader/cards/notes",json={"text":"chat"}).status_code,503)
        self.assertEqual(self.client.post("/reader/ipa",json={"text":"chat"}).status_code,200)

class PhraseTests(unittest.TestCase):
    def test_imperative_ipa(self):
        client = TestClient(app, headers={"X-Parleo":"reader"})
        ipa = client.post("/reader/ipa",json={"text":"Trouvez un ami\nfrançais"}).json()["value"]
        self.assertRegex(ipa, r"tʁuvez? œ̃n ami fʁɑ̃sɛ")
        self.assertNotIn("æ",ipa)
