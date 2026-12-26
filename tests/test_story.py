import unittest
from unittest.mock import Mock

from fastapi.testclient import TestClient

from unittest.mock import patch
with patch.dict("os.environ", PARLEO_PROVIDER="mock"):
    from api import create_app
from story import StoryRequest, build_graph, run_story

DEMO = dict(lesson_ids=["demo"], topic="basket", word_count=[20, 30],
            target_lemmas=["jeudi", "matin"], max_new_lemmas=1)


class GraphTests(unittest.TestCase):
    def setUp(self):
        self.request = StoryRequest(lesson_ids=["test"], topic="basket",
                                    word_count=[1, 3], max_new_lemmas=0)
        self.known = frozenset(["chat"])

    def test_repair_receives_feedback(self):
        generate = Mock(side_effect=[("Pain.",), ("Chat.",)])
        result = run_story(build_graph(generate), self.request, self.known)
        self.assertEqual((result["status"], result["attempt"]), ("ready", 2))
        self.assertIn("pain", str(generate.call_args.args[2]))
        self.assertEqual(result["violations"], ())

    def test_three_failures_keep_snapshot(self):
        generate = Mock(return_value=("Pain.",))
        result = run_story(build_graph(generate), self.request, self.known)
        self.assertEqual(generate.call_count, 3)
        self.assertEqual(result["status"], "needs_revision")
        self.assertEqual([r["metrics"]["coverage"] for r in result["history"]], [0]*3)

    def test_empty_draft(self):
        result = run_story(build_graph(lambda *_: ()), self.request, self.known)
        self.assertEqual(result["status"], "needs_revision")
        self.assertEqual(result["metrics"], {})


class ApiTests(unittest.TestCase):
    def setUp(self):
        with patch.dict("os.environ", PARLEO_PROVIDER="mock"):
            self.client = TestClient(create_app())

    def test_demo(self):
        response = self.client.post("/v1/stories", json=DEMO)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["source"], "mock")
        self.assertEqual([r["status"] for r in data["history"]], ["retry", "ready"])
        self.assertEqual(data["metrics"]["unknown_forms"], ["basket"])
        self.assertEqual(data["metrics"]["target_hit_rate"], 1)
        self.assertEqual(len(data["sentences"]), 4)

    def test_import_and_revision(self):
        lesson = dict(lesson_id="tiny", known_forms=["Jeudi", "jeudi", "matin"])
        data = self.client.post("/v1/vocabulary/import", json=lesson).json()
        self.assertEqual(data["duplicates"], ["jeudi"])
        result = self.client.post("/v1/stories", json={**DEMO, "lesson_ids":["tiny"]}).json()
        self.assertEqual(result["status"], "needs_revision")
        self.assertEqual(result["attempt"], 3)
        self.assertEqual(result["metrics"]["hits"], 2)

    def test_reject_invalid_plans(self):
        for patch, code in [({"lesson_ids":["absent"]}, 404), ({"word_count":[3, 1]}, 422),
                            ({"min_coverage":1.1}, 422), ({"target_lemmas":["x","y"]}, 422)]:
            response = self.client.post("/v1/stories", json={**DEMO, **patch})
            self.assertEqual(response.status_code, code)
