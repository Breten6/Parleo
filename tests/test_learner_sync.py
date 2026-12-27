import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
import learner_sync
import mobile


class SyncTests(unittest.TestCase):
    def test_private_access_and_revision(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(learner_sync, "database", Path(folder)/"test.sqlite"), patch.dict(os.environ, PARLEO_HOST="testserver", PARLEO_OWNER="person"):
            client = TestClient(mobile.app)
            self.assertEqual(client.get("/").status_code,403)
            client.headers.update({"Tailscale-User-Login":"other"})
            self.assertEqual(client.get("/study/app.js").status_code,403)
            client.headers.update({"Tailscale-User-Login":"person"})
            self.assertEqual(client.get("/learner").status_code,403)
            client.headers.update({"X-Parleo":"sync"})
            self.assertEqual(client.get("/learner",headers={"Origin":"https://other"}).status_code,403)
            state = client.get("/learner").json()
            state["wordBank"] = [["chat","master"]]
            self.assertEqual(client.put("/learner",json=state).status_code,200)
            self.assertEqual(client.put("/learner",json=state).status_code,409)
            self.assertEqual(client.get("/learner").json()["wordBank"],state["wordBank"])
