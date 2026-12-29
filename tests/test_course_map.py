import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from study import core
import tutor
import course_map


class CourseMapTests(unittest.TestCase):
    def post(self, keys, headers=None):
        return TestClient(core).post("/tutor/course-map", json={"lessons":keys},
                                     headers=headers if headers is not None else {"X-Parleo":"tutor"})

    def test_boundary(self):
        self.assertEqual(self.post(["1:1"],{}).status_code,403)
        self.assertEqual(self.post(["1:1"],{"X-Parleo":"tutor","Sec-Fetch-Site":"cross-site"}).status_code,403)
        for keys in ([],["a"]*41):
            self.assertEqual(self.post(keys).status_code,422)
        for keys in (["1:1","1:1"],["../private"]):
            self.assertEqual(self.post(keys).status_code,404)

    def test_missing_source(self):
        with TemporaryDirectory() as temp:
            node,=course_map.build(Path(temp),[dict(unit="1",number="1",title="Test",terms=["ami"])],
                                    lambda _: [dict(pdf=1,printed=1)], lambda _: [])
            self.assertFalse(node["pages"] or node["tracks"] or node["examples"])
            self.assertIsNone(node["words"][0]["source"])

    @unittest.skipUnless(os.getenv("PARLEO_EVAL_COURSE"),"Authorized local edition required")
    def test_join(self):
        with patch.object(tutor,"root",Path(os.environ["PARLEO_EVAL_COURSE"])):
            result=self.post(["1:4","1:1"])
            self.assertIn("no-store",result.headers["cache-control"])
            self.assertEqual([x["number"] for x in result.json()],["1","4"])
            for x in result.json():
                self.assertTrue(x["tracks"] and x["words"] and x["workbook"])
                self.assertTrue(any(w["source"] for w in x["words"]))
                for w in x["words"]:
                    if w["source"]:
                        self.assertIn(w["source"],x["examples"])
                for p in x["patterns"]:
                    self.assertIn(p["source"],x["examples"])
                for a in x["tracks"]:
                    self.assertEqual(a["lesson"],int(x["number"]))
