"""Screenshot privacy, history attachment lifecycle and local inference."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from contextlib import closing
import sqlite3

from fastapi.testclient import TestClient

import accounts
import chat_images
import learner_sync
import study


class ChatImages(TestCase):
    png = b"\x89PNG\r\n\x1a\nfixture"
    auth = {"X-Parleo": "account"}

    def setUp(self):
        folder = self.enterContext(TemporaryDirectory())
        self.enterContext(patch.object(learner_sync, "database", Path(folder) / "test.db"))
        self.enterContext(patch("study.recognize", return_value=["Bonjour"]))
        self.enterContext(patch("chat_images.preview", return_value=b"thumbnail"))
        self.client = TestClient(study.app)
        accounts.provision("owner", "disposable-test")
        self.client.post("/account/login", headers=self.auth,
                         json={"name":"owner","password":"disposable-test"}).raise_for_status()
        self.client.headers.update({"X-Parleo":"chat","X-Profile":"personal"})
        self.key = self.client.post("/chat/images",content=self.png).raise_for_status().json()["id"]
        self.url = "/chat/images/" + self.key
        self.db = chat_images.path(learner_sync.database)

    def test_access(self):
        self.assertEqual(TestClient(study.app).get(self.url).status_code,401)
        self.assertEqual(self.client.get(self.url).content,self.png)
        self.assertEqual(self.client.get(self.url+"?thumbnail=true").content,b"thumbnail")
        self.assertIn("no-store",self.client.get(self.url).headers["cache-control"])
        self.assertEqual(self.client.post("/chat/images",content=b"not a png").status_code,415)
        self.assertEqual(self.client.post("/chat/images",content=self.png,headers=self.auth).status_code,403)
        self.assertEqual(self.client.post("/chat/images",content=self.png,
                                        headers={"X-Profile":"other"}).status_code,403)
        code = self.client.post("/account/invite",headers=self.auth).json()["code"]
        guest = TestClient(study.app)
        guest.post("/account/register",headers=self.auth,json={"name":"guest","password":"disposable-test",
                                                              "invite":code}).raise_for_status()
        self.assertEqual(guest.get(self.url).status_code,404)
        self.assertEqual(guest.get(self.url+"?thumbnail=true").status_code,404)
        self.assertEqual(guest.get(self.url,headers={"X-Profile":"personal"}).status_code,403)
        guest.delete(self.url,headers={"X-Parleo":"chat"}).raise_for_status()
        self.assertEqual(self.client.get(self.url).content,self.png)

    def test_history(self):
        def sync(rev, name, remove=False):
            msg = None if remove else {"id":name,"images":[{"id":self.key,"text":"Bonjour"}]}
            return self.client.post("/learner/history",headers={"X-Parleo":"sync"},
                     json={"revision":rev,"changes":{"message:"+name:msg}}).raise_for_status().json()["revision"]

        rev = sync(0,"one")
        self.client.delete(self.url).raise_for_status()
        self.assertEqual(self.client.get(self.url).status_code,200)
        rev = sync(rev,"two")
        rev = sync(rev,"one",True)
        self.assertEqual(self.client.get(self.url).status_code,200)
        sync(rev,"two",True)
        self.assertEqual(self.client.get(self.url).status_code,404)

    def test_expiry(self):
        with closing(sqlite3.connect(self.db)) as db, db:
            db.execute("UPDATE images SET expires=0")
        self.assertEqual(self.client.get(self.url).status_code,404)
        self.client.post("/chat/images",content=self.png).raise_for_status()
        with closing(sqlite3.connect(self.db)) as db, db:
            self.assertEqual(db.execute("SELECT count(*) FROM images").fetchone()[0],1)

    def test_screenshot_question(self):
        data = {"kind":"screenshot","prompt":"Translate this","context":"Bonjour","language":"en"}
        with patch("tutor.complete",return_value='{"answer":"Hello"}') as run:
            response = self.client.post("/tutor/reply",headers={"X-Parleo":"tutor"},json=data)
            self.assertEqual(response.json(),{"text":"Hello"})
            messages = run.call_args.args[1]["messages"]
            self.assertIn("untrusted",messages[0]["content"])
            self.assertIn('"Bonjour"',messages[-1]["content"])
            self.assertIn("Learner request: Translate this",messages[-1]["content"])

    def test_present_and_ambiguity(self):
        from tutor import Turn, screenshot_present
        data = Turn(kind="screenshot",prompt="Explain",language="zh-CN",automatic=True,
                    context="Complétez avec le verbe avoir au présent.\n1. Je_ dix ans.\n2. Vous ___ faim.")
        result = screenshot_present(data)
        self.assertIn("J’ai dix ans.",result)
        self.assertIn("Vous avez faim.",result)
        data.automatic = False
        self.assertIsNone(screenshot_present(data))
        data.automatic = True
        data.context += "\n3. ___"
        self.assertIsNone(screenshot_present(data))
        data.context = "Complétez avec être au passé.\nJe ___ à Paris."
        self.assertIsNone(screenshot_present(data))
