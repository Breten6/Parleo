import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from fastapi.testclient import TestClient

import study
import workbook_index as index


class WorkbookIndexTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.dir = self.root / "workbook-guide"
        self.dir.mkdir()
        sources = self.root / "references"
        sources.mkdir()
        refs = {}
        for name in ("workbook.pdf", "answers.pdf"):
            path = sources / name
            path.write_bytes(name.encode())
            refs[name] = index.digest(path)
        self.clip = self.dir / "3-1-q.jpg"
        self.clip.write_bytes(b"test")
        self.first = "Écoutez les voyageurs devant le cinéma et repérez les villes françaises."
        self.other = "Retrouvez les prénoms des personnes dans les dialogues enregistrés hier."
        self.data = dict(refs=refs, files={self.clip.name: index.digest(self.clip)},
                         matches={"3": {"1": self.first, "2": self.other}},
                         pages={"3": dict(pdf=6, printed=3, exercises={"1": {}, "2": {}})})
        self.write()

    def write(self):
        (self.dir / "index.json").write_text(json.dumps(self.data))

    def test_no_ocr_in_match_and_no_guessing(self):
        guide = index.load(self.root)
        self.assertEqual(list(guide.match(self.first.replace("é", "e"))["exercises"]), ["1"])
        self.assertEqual(guide.match(self.first+" "+self.other), self.data["pages"]["3"])
        for prompt in ("Page 3", "Complétez", "Trouvez les mots.", "3 1 2 3 4"):
            self.assertIsNone(guide.match(prompt))
        self.data["matches"]["4"] = self.data["matches"]["3"]
        self.data["pages"]["4"] = dict(self.data["pages"]["3"], pdf=7, printed=4)
        self.write()
        self.assertIsNone(index.load(self.root).match(self.first))

    def test_edition_and_clip_integrity(self):
        self.assertEqual(index.clip(self.root, self.clip.name), self.clip)
        for name in ("index.json", "../3-1-q.jpg", "3-1-a2.jpg", "5-1-q.jpg"):
            self.assertIsNone(index.clip(self.root, name))
        self.clip.write_bytes(b"changed")
        self.assertIsNone(index.clip(self.root, self.clip.name))
        (self.root / "references/answers.pdf").write_bytes(b"new edition")
        self.assertIsNone(index.load(self.root))

    def test_reject_external_embedding(self):
        with TestClient(study.core) as client:
            response = client.get("/tutor/workbook-clip/3-1-q.jpg", headers={"Sec-Fetch-Site": "cross-site"})
            self.assertEqual(response.status_code, 403)
