"""Exercise account boundaries without accessing personal materials."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
import accounts
import learner_sync
import study
import tutor


class PrivateLibrary(TestCase):
    def test_library_is_owner_only(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            with patch.object(learner_sync, "database", root / "test.sqlite"), \
                    patch.object(study, "root", root), patch.object(tutor, "root", root / "private"):
                accounts.provision("owner", "test-only-password")
                book = root / "private/book"
                book.mkdir(parents=True)
                (book / "catalog.json").write_text('{"lessons":[]}')
                assets = root / "private/references"
                assets.mkdir()
                (assets / "student.pdf").write_bytes(b"owner only")
                client = TestClient(study.app)
                path = "/textbook/assets/student.pdf"
                self.assertEqual(client.get(path).status_code, 401)
                headers = {"X-Parleo": "account"}
                data = {"name": "owner", "password": "test-only-password"}
                self.assertEqual(client.post("/account/login", json=data, headers=headers).status_code, 200)
                self.assertEqual(client.get(path).content, b"owner only")
                data.update(name="other", owner=data["password"])
                self.assertEqual(client.post("/account/register", json=data, headers=headers).status_code, 401)
                data["invite"] = client.post("/account/invite", headers=headers).json()["code"]
                self.assertEqual(client.post("/account/register", json=dict(data,name="owner"), headers=headers).status_code,409)
                self.assertEqual(client.post("/account/register", json=data, headers=headers).status_code, 200)
                self.assertEqual(client.post("/account/invite",headers=headers).status_code,403)
                self.assertEqual(client.post("/account/register",json=dict(data,name="third"),headers=headers).status_code,401)
                for url in (path, "/textbook/one", "/tutor/passages/1/1"):
                    self.assertEqual(client.get(url, headers={"X-Profile":"personal",
                        "X-Parleo":"textbook" if url.startswith("/textbook") else "tutor"}).status_code, 404)
                self.assertEqual(client.get("/tutor/catalog").json(), [])
                self.assertEqual(client.get("/learner", headers={"X-Profile":"personal",
                    "X-Parleo":"sync"}).status_code, 403)

    def test_concurrent_redemption_and_expiration(self):
        from concurrent.futures import ThreadPoolExecutor
        import sqlite3
        from contextlib import closing
        with TemporaryDirectory() as folder, patch.object(learner_sync, "database", Path(folder)/"test.db"):
            accounts.provision("owner","test-password")
            owner = TestClient(study.app,headers={"X-Parleo":"account"})
            self.assertEqual(owner.post("/account/login",json={"name":"owner","password":"test-password"}).status_code,200)
            def redeem(name):
                return TestClient(study.app).post("/account/register",headers={"X-Parleo":"account"},
                    json={"name":name,"password":"test-password","invite":code}).status_code
            code = owner.post("/account/invite").json()["code"]
            with closing(sqlite3.connect(learner_sync.database)) as db, db:
                db.execute("UPDATE invites SET expires=0")
            self.assertEqual(redeem("expired"),401)
            code = owner.post("/account/invite").json()["code"]
            with ThreadPoolExecutor(2) as pool:
                self.assertEqual(sorted(pool.map(redeem,["alice","bob"])),[200,401])
