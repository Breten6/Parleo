import base64
import io
import os
import unittest
import tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import google_voice
import wave
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import core as app


class GoogleVoiceTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        override = patch("google_voice.ledger", Path(folder.name) / "test.sqlite")
        override.start()
        self.addCleanup(override.stop)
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

    @patch.dict(os.environ, PARLEO_GOOGLE_TOKEN="mock", PARLEO_GOOGLE_PROJECT="demo")
    @patch("google_voice.httpx.Client")
    def test_stop_before_transfer(self, http):
        google_voice.reserve(google_voice.LIMIT - 6)
        response = self.client.post("/reader/speech", json={**self.data, "cloud_consent": True})
        self.assertEqual(response.status_code, 429)
        self.assertEqual(response.headers["X-Parleo-Speech"], "limit")
        self.assertEqual(self.client.get("/reader/voices").json()["remaining"], 6)
        http.assert_not_called()

    def test_parallel_last_characters(self):
        google_voice.reserve(google_voice.LIMIT - 1)
        def attempt(_):
            try:
                google_voice.reserve(1)
                return True
            except google_voice.HTTPException as error:
                self.assertEqual(error.status_code, 429)
                return False
        with ThreadPoolExecutor(4) as pool:
            self.assertEqual(sum(pool.map(attempt, range(4))), 1)
        with patch("google_voice.time.time", return_value=google_voice.time.time()+33*86400):
            self.assertEqual(google_voice.reserve(0), google_voice.LIMIT)

    @patch.dict(os.environ, PARLEO_GCLOUD="/test/cli", PARLEO_GOOGLE_PROJECT="demo")
    @patch("google_voice._cached", None)
    @patch("google_voice.subprocess.run")
    def test_profile_token_cache_and_limits(self, run):
        self.assertEqual(google_voice.LIMIT, 500_000)
        self.assertEqual(google_voice.WINDOW, 32 * 86400)
        run.return_value.stdout = "test-only\n"
        with patch("google_voice.time.monotonic", return_value=0):
            self.assertEqual(google_voice.access_token(), "test-only")
            self.assertEqual(google_voice.access_token(), "test-only")
            self.assertEqual(run.call_count, 1)
        with patch("google_voice.time.monotonic", return_value=301):
            run.return_value.stdout = "next"
            self.assertEqual(google_voice.access_token(), "next")
            self.assertEqual(run.call_count, 2)

    @patch("google_voice.synthesize")
    def test_private_recording_replay(self, synth):
        synth.return_value=google_voice.Response(b"mock-audio",media_type="audio/wav")
        from fastapi import FastAPI,Request
        service=FastAPI()
        @service.middleware("http")
        async def profile(request: Request, call_next):
            request.state.profile=request.headers["profile"]
            return await call_next(request)
        service.mount("/",app)
        client=TestClient(service,headers={"profile":"one","X-Parleo":"reader"})
        for _ in range(2):
            self.assertEqual(client.post("/reader/speech",json={**self.data,"cloud_consent":True}).content,b"mock-audio")
        synth.assert_called_once()
        rows=client.get("/reader/recordings").json()["items"]
        self.assertEqual(len(rows),1)
        path="/reader/recordings/"+str(rows[0]["id"])
        self.assertEqual(client.get(path).content,b"mock-audio")
        self.assertEqual(client.get(path,headers={"profile":"two"}).status_code,404)
        self.assertEqual(client.delete(path,headers={"profile":"two"}).status_code,404)
        self.assertEqual(client.delete(path).status_code,204)
        self.assertEqual(client.get(path).status_code,404)

    @patch("google_voice.synthesize")
    def test_daily_consent_and_saved_speech(self, synth):
        synth.return_value=google_voice.Response(b"mock-audio",media_type="audio/wav")
        def speak(text,**extra):
            return self.client.post("/reader/speech",json={**self.data,"text":text,**extra})
        with patch("google_voice.today",return_value="2026-01-01"):
            self.assertEqual(speak("Bonjour").headers["X-Parleo-Speech"],"confirm")
            synth.assert_not_called()
            self.assertFalse(google_voice.approved("personal"))
            self.assertEqual(speak("Bonjour",cloud_consent=True,daily=True).status_code,200)
            self.assertEqual(speak("Bonsoir").status_code,200)
            self.assertFalse(google_voice.approved("other"))
            google_voice.reserve(117)
            data=self.client.get("/reader/voices").json()
            self.assertEqual((data["used"],data["remaining"],data["cached"]),(117,499883,2))
        with patch("google_voice.today",return_value="2026-01-02"):
            self.assertEqual(speak("Salut").status_code,403)
            google_voice.reserve(google_voice.LIMIT-117)
            self.assertEqual(speak("Bonjour").headers["X-Parleo-Speech"],"saved")
            self.assertEqual(synth.call_count,2)
            self.assertEqual(google_voice.reserve(0),0)

    @patch.dict(os.environ, PARLEO_GOOGLE_TOKEN="mock", PARLEO_GOOGLE_PROJECT="demo")
    @patch("google_voice.httpx.Client")
    def test_breath_only_retry_and_cache(self,http):
        from unittest.mock import Mock
        def clip(level):
            buf=io.BytesIO()
            with wave.open(buf,"wb") as out:
                out.setparams((1,2,24000,0,"NONE",""))
                out.writeframes(level.to_bytes(2,"little")*4800)
            response=Mock()
            response.raise_for_status.return_value.json.return_value={"audioContent":base64.b64encode(buf.getvalue()).decode()}
            return response
        post=http.return_value.__enter__.return_value.post
        post.side_effect=[clip(865),clip(18000),clip(521),clip(500)]
        def say(word):
            return self.client.post("/reader/speech",json={**self.data,"text":word,"cloud_consent":True})
        self.assertEqual(say("bien").status_code,200)
        self.assertEqual(say("bien").headers["X-Parleo-Speech"],"saved")
        self.assertEqual(say("bon").status_code,503)
        self.assertEqual([call.kwargs["json"]["input"]["text"] for call in post.call_args_list],
                         ["bien","Bien.","bon","Bon."])
        self.assertEqual(google_voice.reserve(0),google_voice.LIMIT-16)
        self.assertEqual(self.client.get("/reader/voices").json()["cached"],1)
