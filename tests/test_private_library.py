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
                self.assertEqual(client.post("/account/register", json=data, headers=headers).status_code, 200)
                for url in (path, "/textbook/one", "/tutor/passages/1/1"):
                    self.assertEqual(client.get(url, headers={"X-Profile":"personal",
                        "X-Parleo":"textbook" if url.startswith("/textbook") else "tutor"}).status_code, 404)
                self.assertEqual(client.get("/tutor/catalog").json(), [])
                self.assertEqual(client.get("/learner", headers={"X-Profile":"personal",
                    "X-Parleo":"sync"}).status_code, 403)
