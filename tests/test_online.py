"""Test the production ingress against a disposable account database."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
import accounts
import learner_sync
import online


class Online(TestCase):
    def test_original_ui_and_sync(self):
        host = "study.example.org"
        secret = "test" * 16
        with TemporaryDirectory() as folder, patch.dict(os.environ, PARLEO_HOST=host, PARLEO_GATE=secret), \
                patch.object(learner_sync, "database", Path(folder) / "test.db"):
            accounts.provision("owner", "test-password")
            client = TestClient(online.app, base_url="https://" + host)
            self.assertEqual(client.get("/").status_code, 403)
            client.headers.update({"X-Parleo-Gate":secret, "Origin":"https://" + host, "X-Parleo":"account"})
            self.assertEqual(client.post("/account/login", headers={"Origin":"https://elsewhere.test"}).status_code, 403)
            login = client.post("/account/login", json={"name":"owner","password":"test-password"})
            self.assertEqual(login.status_code, 200)
            self.assertIn("Secure", login.headers["set-cookie"])
            self.assertIn('data-profile="personal"', client.get("/").text)
            self.assertEqual(client.get("/study/app.js").content, Path("web/app.js").read_bytes())
            client.headers.update({"X-Profile":"personal","X-Parleo":"sync"})
            data = {"revision":0,"position":None,"wordBank":[["bonjour","master"]]}
            self.assertEqual(client.put("/learner",json=data).status_code, 200)
            self.assertEqual(client.get("/learner").json()["wordBank"],data["wordBank"])
            self.assertEqual(client.post("/learner/history",json={"revision":0,"changes":{}}).status_code,200)
