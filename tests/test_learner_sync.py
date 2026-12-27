import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
import learner_sync
import mobile
import accounts


def sign_in(client):
    accounts.provision("owner","disposable-test")
    assert client.post("/account/login",headers={"X-Parleo":"account"},
                       json={"name":"owner","password":"disposable-test"}).status_code==200
    client.headers.update({"X-Profile":"personal"})


class SyncTests(unittest.TestCase):
    def test_private_access_and_revision(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(learner_sync, "database", Path(folder)/"test.sqlite"), patch.dict(os.environ, PARLEO_HOST="testserver", PARLEO_OWNER="person"):
            client = TestClient(mobile.app)
            self.assertEqual(client.get("/").status_code,403)
            client.headers.update({"Tailscale-User-Login":"other"})
            self.assertEqual(client.get("/study/app.js").status_code,403)
            client.headers.update({"Tailscale-User-Login":"person"})
            sign_in(client)
            self.assertEqual(client.get("/learner").status_code,403)
            client.headers.update({"X-Parleo":"sync"})
            self.assertEqual(client.get("/learner",headers={"Origin":"https://other"}).status_code,403)
            state = client.get("/learner").json()
            state["wordBank"] = [["chat","master"]]
            self.assertEqual(client.put("/learner",json=state).status_code,200)
            self.assertEqual(client.put("/learner",json=state).status_code,409)
            self.assertEqual(client.get("/learner").json()["wordBank"],state["wordBank"])

    def test_history_identity_and_pending_answer(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(learner_sync, "database", Path(folder)/"test.sqlite"):
            pin = Path(folder)/"mobile"/"owner"
            pin.parent.mkdir()
            pin.write_text("person")
            client = TestClient(mobile.study, headers={"X-Parleo":"sync"})
            sign_in(client)
            def send(changes):
                return client.post("/learner/history",json={"revision":0,"changes":changes})
            message = {"id":"m","prompt":"test","run":"r"}
            self.assertEqual(send({"message:m":message}).status_code,200)
            message["answer"] = {"text":"saved"}
            self.assertEqual(send({"message:m":message}).json()["changes"]["message:m"],message)
            with patch.dict(os.environ, PARLEO_OWNER="other"):
                self.assertEqual(send({}).status_code,403)
            pin.write_text("other")
            self.assertEqual(send({}).json()["changes"],{})

    def test_profile_language(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(learner_sync, "database", Path(folder)/"test.sqlite"):
            client = TestClient(mobile.study,headers={"X-Parleo":"sync"})
            sign_in(client)
            self.assertEqual(client.get("/learner/language").json()["language"],"en")
            self.assertEqual(client.put("/learner/language",json={"language":"zh-CN"}).status_code,200)
            self.assertIn('data-language="zh-CN"',client.get("/").text)
            self.assertEqual(client.put("/learner/language",json={"language":"xx"}).status_code,422)
            self.assertEqual(learner_sync.language_for("another"),"en")
