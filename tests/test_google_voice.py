import base64
import io
import os
import unittest
import wave
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import app


class GoogleVoiceTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app, headers={"X-Parleo": "reader"})
        self.data = {"text": "Bonjour", "voice": "fr-CA-Chirp3-HD-Aoede"}

    @patch.dict(os.environ, {}, clear=True)
    @patch("google_voice.httpx.Client")
    def test_no_transfer(self, http):
        def send(**kwargs):
            return self.client.post("/reader/speech", json={**self.data, **kwargs}).status_code
        self.assertEqual(send(), 403)
        self.assertEqual(send(cloud_consent=True), 503)
        self.assertEqual(send(voice="unknown", cloud_consent=True), 422)
        http.assert_not_called()

    @patch.dict(os.environ, PARLEO_GOOGLE_TOKEN="mock", PARLEO_GOOGLE_PROJECT="demo")
    @patch("google_voice.httpx.Client")
    def test_canadian_request(self, http):
        buf = io.BytesIO()
        with wave.open(buf, "wb") as out:
            out.setparams((1, 2, 24000, 0, "NONE", ""))
            out.writeframes(b"ab")
        post = http.return_value.__enter__.return_value.post
        post.return_value.raise_for_status.return_value.json.return_value = {
            "audioContent": base64.b64encode(buf.getvalue()).decode()}
        res = self.client.post("/reader/speech", json={**self.data, "cloud_consent": True})
        self.assertEqual(res.content, buf.getvalue())
        self.assertEqual(post.call_args.kwargs["json"]["voice"]["languageCode"], "fr-CA")
