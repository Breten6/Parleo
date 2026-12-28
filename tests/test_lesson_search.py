"""No student book, model or account needed."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest

from fastapi.testclient import TestClient

import lesson_search as ls
import study
import teaching_checks as checks


class LessonSearchTest(unittest.TestCase):
    def setUp(self):
        self.rows = [
            dict(text=text, unit="2", number="6", printed=43, pdf=45)
            for text in ("J’aime la lecture et le sport.", "Je parle japonais.")
        ]

    def test_edition_ocr_and_contiguous_source(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "references").mkdir()
            (root / "p0/student").mkdir(parents=True)
            pdf = root / "references/student.pdf"
            pdf.write_bytes(b"test")
            source = root / "p0/student/45.txt"
            source.write_text("Je parle japonais.")
            rows = ls.common_sentences(
                source.read_text(), "Je parle japonais. Une autre phrase."
            )
            self.assertEqual(rows, ["Je parle japonais."])
            self.assertFalse(
                ls.common_sentences("Je parle japonais.", "Je parle anglais.")
            )
            (root / "lesson-index.json").write_text(
                json.dumps(
                    {
                        "pdf": hashlib.sha256(pdf.read_bytes()).hexdigest(),
                        "pages": {
                            "45": {
                                "source": hashlib.sha256(
                                    source.read_bytes()
                                ).hexdigest(),
                                "rows": rows + ["Une invention."],
                            }
                        },
                    }
                )
            )

            def read():
                return list(ls.read_pages(root, [("2", "6", dict(pdf=45, printed=43))]))

            self.assertEqual(read(), [self.rows[1]])
            source.write_text("Je parle italien.")
            self.assertFalse(read())
            source.write_text("Je parle japonais.")
            pdf.write_bytes(b"another edition")
            self.assertFalse(read())

    def test_rewrite_and_strict(self):
        q = ls.Search(
            prompt="换一种说法", lessons=["2:6"], quote="J’aime lire.", required=True
        )
        answer = ls.search(q, self.rows, self.fail)
        self.assertIn("按原句简化", answer["text"])
        self.assertEqual(answer["sources"][0]["text"], self.rows[0]["text"])
        q.strict = True
        self.assertEqual(
            ls.search(q, self.rows, self.fail)["text"], self.rows[0]["text"]
        )
        self.assertFalse(ls.search(q, [], self.fail)["sources"])

    def test_model_cannot_set_source_or_supply_an_answer(self):
        q = ls.Search(prompt="课本中提到了哪种语言？", lessons=["2:6"], required=True)
        for bad in (None, -1, True, 0, 3, {}, "Je parle anglais."):
            self.assertFalse(ls.search(q, self.rows, lambda *_: bad)["sources"])
        response = ls.search(q, self.rows, lambda *_: 2)
        self.assertEqual(response["sources"][0]["pdf"], 45)
        self.assertIn(self.rows[1]["text"], response["text"])
        q.prompt = "课本里有 « Je parle anglais » 吗？"
        self.assertFalse(ls.search(q, self.rows, self.fail)["sources"])
        self.assertFalse(ls.cue_candidates("谁在花园里？", [dict(text="Qui est-ce ?")]))

    def test_unsupported_attribution(self):
        for text in (
            "没有更简单的说法。",
            "必须说这样。",
            "Lesson 3 teaches this.",
            "La seule façon de dire cela.",
            "教材里写了。",
        ):
            with self.assertRaises(checks.Rejected):
                checks.attribution(text)
        checks.attribution("可以这样说。")

    def test_access(self):
        with TestClient(study.core) as client:
            data = dict(prompt="example", lessons=["2:6"])
            self.assertEqual(client.post("/tutor/evidence", json=data).status_code, 403)
            data["lessons"] = ["unknown"]
            self.assertEqual(
                client.post(
                    "/tutor/evidence", json=data, headers={"X-Parleo": "tutor"}
                ).status_code,
                422,
            )
