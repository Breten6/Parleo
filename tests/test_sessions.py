"""Check session lifetimes with an isolated learner database."""
from contextlib import closing
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import time
from unittest import TestCase
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
import accounts
import learner_sync


class SessionTests(TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.database = Path(folder.name) / "test.db"
        target = patch.object(learner_sync, "database", self.database)
        target.start()
        self.addCleanup(target.stop)
        accounts.provision("owner", "test-password")
        self.client = TestClient(accounts.protect(FastAPI()), headers={"X-Parleo": "account"})
        self.credentials = {"name": "owner", "password": "test-password"}

    def test_build_matches_before_and_after_sign_in(self):
        version = self.client.get("/health").json()["version"]
        self.assertRegex(version, r"^v0\.1(?:\.\d+|-local)$")
        badge = f'id="buildVersion">{version}</span>'
        self.assertIn(badge, self.client.get("/").text)
        self.assertEqual(self.client.post("/account/login", json=self.credentials).status_code, 200)
        page = self.client.get("/").text
        self.assertIn(badge, page)
        self.assertIn(f"/study/chat.js?v={version}", page)
        self.assertNotIn("__PARLEO_VERSION__", page)

    def test_default_lifetime_and_revocation(self):
        client = self.client
        self.assertEqual(client.get("/account/session").status_code, 401)
        login = client.post("/account/login", json=self.credentials)
        cookie = login.headers["set-cookie"]
        for part in ("Max-Age=2592000", "SameSite=strict", "HttpOnly"):
            self.assertIn(part, cookie)
        token = client.cookies[accounts.COOKIE]
        self.assertEqual(client.get("/account/session").status_code, 204)
        self.assertEqual(client.post("/account/logout").status_code, 204)
        client.cookies.set(accounts.COOKIE, token)
        self.assertEqual(client.get("/account/session").status_code, 401)

    def test_temporary_registration_and_server_expiry(self):
        client = self.client
        self.assertEqual(client.post("/account/login", json=dict(self.credentials, remember="false")).status_code, 400)
        client.post("/account/login", json=self.credentials)
        invite = client.post("/account/invite").json()["code"]
        response = client.post("/account/register", json=dict(self.credentials, name="second", remember=False, invite=invite))
        self.assertEqual(response.status_code, 200)
        cookie = response.headers["set-cookie"].lower()
        self.assertNotIn("max-age", cookie)
        self.assertNotIn("expires", cookie)
        self.assertEqual(client.get("/account/session").status_code, 204)
        with closing(sqlite3.connect(self.database)) as db, db:
            rows = db.execute("SELECT name,expires FROM sessions").fetchall()
            self.assertEqual(len(rows), 1)
            self.assertEqual(rows[0][0], "second")
            self.assertAlmostEqual(rows[0][1] - time.time(), 12 * 3600, delta=5)
            db.execute("UPDATE sessions SET expires=0")
        self.assertEqual(client.get("/account/session").status_code, 401)
        self.assertNotIn("data-profile=", client.get("/").text)
