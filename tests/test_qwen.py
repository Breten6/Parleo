import json
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from qwen import QwenGenerator, configured_generator
from story import mock_generator

with patch.dict("os.environ", PARLEO_PROVIDER="mock"):
    from api import create_app

TASK = dict(lesson_ids=["demo"], topic="lecture", word_count=[2, 5],
            target_lemmas=["jeudi"], min_coverage=1)


def reply(content, reason="stop"):
    return httpx.Response(200, json={"choices": [
        {"finish_reason": reason, "message": {"content": content}}
    ]})


class QwenTests(unittest.TestCase):
    def send(self, *responses):
        self.requests = []

        def handle(request):
            self.requests.append(request)
            response = responses[len(self.requests)-1]
            if isinstance(response, Exception):
                raise response
            return response

        generator = QwenGenerator("ws-demo", "fake-key", httpx.MockTransport(handle))
        with TestClient(create_app(simulated_qwen=generator)) as client:
            return client.post("/v1/stories", json=TASK)

    def test_feedback_round_trip(self):
        response = self.send(reply('{"sentences":["Jeudi, je nage."]}'),
                             reply('{"sentences":[" Jeudi, je lis. "]}'))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["source"], "qwen_simulated")
        self.assertEqual(data["sentences"], ["Jeudi, je lis."])
        self.assertEqual(data["metrics"]["coverage"], 1)
        self.assertEqual(data["attempt"], 2)
        request = self.requests[1]
        self.assertEqual(request.headers["Authorization"], "Bearer fake-key")
        self.assertEqual(request.url.path, "/compatible-mode/v1/chat/completions")
        body = json.loads(request.content)
        self.assertEqual(body["response_format"]["type"], "json_object")
        self.assertFalse(body["enable_thinking"])
        task = json.loads(body["messages"][1]["content"])
        self.assertNotIn("lesson_ids", task)
        self.assertIn("nage", str(task["previous_violations"]))
        self.assertNotIn("nage", task["known_forms"])

    def test_errors_stop_without_leaking(self):
        for upstream, status, code in [
            (httpx.ReadTimeout("fake-key"), 504, "timeout"),
            (httpx.ConnectError("fake-key"), 502, "network_error"),
            (httpx.Response(429, text="fake-key"), 502, "http_429"),
            (httpx.Response(200, json={"choices":[]}), 502, "invalid_response"),
            (reply("{}", "length"), 502, "incomplete_response"),
            (reply("fake-key"), 502, "invalid_json"),
            (reply('{"sentences":[]}'), 502, "invalid_draft"),
            (reply('{"sentences":[" "]}'), 502, "invalid_draft"),
            (reply('{"sentences":["Je lis."],"coverage":1}'), 502, "invalid_draft"),
        ]:
            with self.subTest(code=code):
                result = self.send(upstream)
                self.assertEqual(result.status_code, status)
                self.assertEqual(result.json()["detail"]["code"], "qwen_" + code)
                self.assertNotIn("fake-key", result.text)
                self.assertEqual(len(self.requests), 1)

    @patch.dict("os.environ", clear=True)
    def test_configuration(self):
        self.assertEqual(configured_generator(), ("mock", mock_generator))
        with patch.dict("os.environ", PARLEO_PROVIDER="qwen"):
            with self.assertRaises(RuntimeError):
                configured_generator()
            with patch.dict("os.environ", QWEN_WORKSPACE_ID="ws-demo", DASHSCOPE_API_KEY="fake"):
                self.assertIsInstance(configured_generator()[1], QwenGenerator)
