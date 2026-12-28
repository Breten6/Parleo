"""Synthetic exercises ensure matching uses text, not filenames or page numbers."""
import json
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

import chat_images
import study
import workbook_match as match


class WorkbookMatchTest(unittest.TestCase):
    def setUp(self):
        self.question = "Complétez les mots puis regardez les dessins et choisissez votre couleur préférée."
        self.row = {"question": self.question, "answer": "bleu"}
        self.page = dict(
            pdf=19,
            exercises={
                "1": self.row,
                "2": {
                    "question": "Combien coûte le billet pour deux personnes sur le train du soir ?",
                    "answer": "12",
                },
            },
        )

    def test_matching_and_crops(self):
        result = match.identify(
            "EXERCICE 4\n" + self.question.replace("é", "e"), [self.page]
        )
        self.assertEqual(list(result["exercises"]), ["1"])
        self.assertIsNone(
            match.identify("Exercice 1. Page 19. Complétez les mots.", [self.page])
        )
        self.assertIsNone(
            match.identify(self.question, [self.page, {**self.page, "pdf": 20}])
        )

    def test_stale_notes(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "workbook-notes.json").write_text(
                json.dumps(
                    {
                        "19": {
                            "1": {
                                "signature": match.signature(self.row),
                                "study": {"en": "blue"},
                            }
                        }
                    }
                )
            )
            match.attach_notes(root, 19, self.page["exercises"])
            self.assertEqual(self.row.pop("study"), {"en": "blue"})
            self.row["answer"] = "vert"
            match.attach_notes(root, 19, self.page["exercises"])
            self.assertNotIn("study", self.row)

    def test_webp_envelope(self):
        data = b"RIFF" + (12).to_bytes(4, "little") + b"WEBPVP8 " + bytes(4)
        self.assertTrue(chat_images.is_webp(data))
        for bad in (data[:-1], data.replace(b"WEBP", b"WAVE"), b"RIFF"):
            self.assertFalse(chat_images.is_webp(bad))

    def test_locator_returns_no_ocr_or_answers(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "p0/workbook").mkdir(parents=True)
            pages = [{"pdf": 17}, {"pdf": 18}]
            text = self.question + " " + self.page["exercises"]["2"]["question"]
            (root / "p0/workbook/17.txt").write_text(text)
            self.assertEqual(
                match.locate(text, root, pages),
                {"pdf": 17, "unreviewed": True, "text": ""},
            )
            (root / "p0/workbook/18.txt").write_text(text)
            self.assertIsNone(match.locate(text, root, pages))

    def test_gate_and_scope(self):
        with TestClient(study.core) as client:
            payload = dict(text=self.question, lessons=[])
            response = client.post("/tutor/workbook-match", json=payload)
            self.assertEqual(response.status_code, 403)
            response = client.post(
                "/tutor/workbook-match", headers={"X-Parleo": "tutor"}, json=payload
            )
            self.assertIsNone(response.json())
