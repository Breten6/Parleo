import json
import unittest
import wave

from fastapi.testclient import TestClient

from study import core as app, root


class StudyTests(unittest.TestCase):
    def test_local_routes(self):
        with TestClient(app) as client:
            self.assertIn("Parléo", client.get("/").text)
            self.assertIn("jeudi", client.get("/vocabulary").json()["known_forms"])
            self.assertEqual(client.get("/word?word=jeudi").json()["status"], "needs_review")
            self.assertEqual(client.get("/study/lessons.json").status_code, 200)
            self.assertEqual(client.get("/study/.env").status_code, 404)

    def test_practice_material(self):
        courses = json.loads((root / "web/lessons.json").read_text())
        for course in courses:
            self.assertEqual(len(course["quiz"]), 3)
            text = " ".join(fr for fr, zh in course["lines"]).casefold()
            for question, target, answer in course["quiz"]:
                self.assertIn(target.casefold(), text)
                self.assertIn(target.casefold(), answer.casefold())

    @unittest.skipUnless((root / "web/audio").exists(), "Run prepare_audio.py on macOS")
    def test_rendered_audio(self):
        with TestClient(app) as client:
            courses = client.get("/study/lessons.json").json()
            for i, course in enumerate(courses):
                for j in range(len(course["lines"]) + len(course["quiz"])):
                    name = f"{i}-{j}.wav"
                    with wave.open(str(root / "web/audio" / name)) as audio:
                        self.assertGreater(audio.getnframes(), 4000)
                        self.assertTrue(any(audio.readframes(audio.getnframes())))
                    self.assertEqual(client.get("/study/audio/" + name).status_code, 200)
