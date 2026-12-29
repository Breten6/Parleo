"""Verify the log boundary with two disposable users."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

import accounts
import learner_sync
import study


class DiagnosticAccess(TestCase):
    def test_owner_and_guest_are_isolated(self):
        with TemporaryDirectory() as folder, patch.object(learner_sync, "database", Path(folder)/"db.sqlite"):
            accounts.provision("owner", "disposable-test")
            owner,guest = TestClient(study.app),TestClient(study.app)
            route="/account/diagnostics"
            auth={"X-Parleo":"account"}
            self.assertEqual(guest.get(route, headers=auth).status_code,401)
            owner.post("/account/login", headers=auth, json={"name":"owner","password":"disposable-test"}).raise_for_status()
            self.assertEqual(owner.get(route).status_code,403)
            self.assertEqual(owner.get(route,headers={**auth,"Sec-Fetch-Site":"cross-site"}).status_code,403)
            code=owner.post("/account/invite",headers=auth).json()["code"]
            guest.post("/account/register", headers=auth, json={"name":"other","password":"other-test-pass","invite":code}).raise_for_status()
            self.assertEqual(guest.get(route,headers={**auth,"X-Profile":"personal"}).status_code,403)
            before=owner.get(route,headers=auth).json()
            payload={"text":"private exercise sentence 中文"}
            target="/reader/ipa?token=do-not-log"
            guest.post(target,headers={"X-Parleo":"reader"},json=payload)
            self.assertEqual(before,owner.get(route,headers=auth).json())
            failed=owner.post(target,headers={"X-Parleo":"reader"},json=payload)
            self.assertEqual(failed.status_code,422)
            log=owner.get(route,headers=auth)
            event=log.json()[-1]
            self.assertEqual(event["id"],failed.headers["X-Parleo-Trace"])
            self.assertEqual(event["status"],422)
            self.assertEqual(event["route"],"/reader/ipa")
            self.assertIn("no-store",log.headers["cache-control"])
            for secret in [code,"private exercise","disposable-test","do-not-log","parleo_session"]:
                self.assertNotIn(secret, log.text)
            owner.post("/tutor/reply", headers={"X-Parleo":"tutor"},
                       json={"kind":"chat","prompt":"What was my last exam score in private exercise?"}).raise_for_status()
            log=owner.get(route,headers=auth)
            event=log.json()[-1]
            self.assertEqual(event["teachingPolicy"], "source.personal")
            self.assertNotIn("private exercise", log.text)
            with patch("diagnostics.time",return_value=event["at"]/1000+1801):
                self.assertEqual(owner.get(route,headers=auth).json(),[])
