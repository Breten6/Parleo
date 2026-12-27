import json
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from study import core as app


def reply(sentence="Bonjour, je suis dans un café avec mon ami Paul.", second=None):
    line = {"fr":sentence,"zh":"你好，我和朋友在咖啡馆。"}
    return httpx.Response(200, request=httpx.Request("POST","http://localhost"),
                          json={"message":{"content":json.dumps({"lines":[line,dict(line,fr=second or sentence)]})}})


class ListeningTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app, headers={"X-Parleo":"listening"})
        self.data = dict(topic="咖啡馆", practice="café", short=True,
                         known="bonjour je suis dans un café avec mon ami paul")

    def post(self, **changes):
        return self.client.post("/listening",json={**self.data,**changes})

    @patch("listening.httpx.Client.post", side_effect=[reply("Bonjour."), reply()])
    def test_repair(self, model):
        data = self.post().json()
        self.assertEqual(data["status"], "ready")
        self.assertEqual(data["attempts"], 2)
        self.assertEqual(data["metrics"]["hits"], 20)
        self.assertIn("Missing targets", model.call_args.kwargs["json"]["messages"][1]["content"])

    @patch("listening.httpx.Client.post", return_value=reply())
    def test_chapter_does_not_count_as_mastery(self, model):
        data = self.post(known="bonjour café",chapter=self.data["known"]).json()
        self.assertEqual(data["status"],"needs_revision")
        self.assertEqual(data["metrics"]["coverage"],.2)
        self.assertEqual(model.call_count,3)

    @patch("listening.httpx.Client.post", side_effect=httpx.ConnectError("offline"))
    def test_impossible_and_offline(self, model):
        self.assertEqual(self.post(practice="a b c d").status_code,422)
        self.assertEqual(self.post(known="",practice="").status_code,422)
        model.assert_not_called()
        self.assertEqual(self.post().status_code,503)

    @patch("listening.httpx.Client.post",return_value=reply("Bonjour [[rate 999]]"))
    def test_reject_speech_markup(self, model):
        self.assertEqual(self.post().status_code,503)

    @patch("listening.httpx.Client.post", side_effect=[
        reply("Bonjour, je suis dans un jardin avec mon ami Paul.", "Nous allons prendre un verre dans le quartier de Léa."),
        reply("Voici le café.", "Paul est content.")])
    def test_append_missing_target(self, model):
        result = self.post(coverage=0,new_limit=100).json()
        self.assertEqual(result["status"],"ready")
        self.assertEqual(result["metrics"]["total"],26)
        self.assertEqual(result["metrics"]["missing_targets"],[])
        self.assertEqual(len(result["lines"]),4)

    @patch("listening.httpx.Client.post", return_value=reply())
    def test_long_story_sections_and_snapshot(self, model):
        response = self.post(extended=True, known="", coverage=0, new_limit=100).json()
        self.assertEqual(response["status"], "continue")
        self.assertEqual(response["metrics"]["total"], 10)
        # 110 sentences of nine words. Distinct forms exceed the old limit.
        prior = [{"fr": "Bonjour " + " ".join(["mot"+chr(97+i//26)+chr(97+i%26)]*8)+".",
                  "zh": "你好。"} for i in range(110)]
        end = self.post(extended=True, known="", coverage=0, new_limit=100, previous=prior).json()
        self.assertEqual(end["metrics"]["total"], 1000)
        self.assertGreater(len(end["metrics"]["unknown_forms"]),100)
        self.assertEqual(end["status"], "ready")
        self.assertEqual(end["metrics"]["hits"],0)
        strict=self.post(extended=True,previous=prior).json()
        self.assertEqual(strict["status"],"needs_revision")
        self.assertEqual(strict["metrics"]["missing_targets"],[])

    @patch("listening.httpx.Client.post", return_value=reply())
    def test_duplicate_section_cannot_loop(self, model):
        prior = reply().json()["message"]["content"]
        result=self.post(extended=True,previous=json.loads(prior)["lines"])
        self.assertEqual(result.status_code,503)
        self.assertEqual(model.call_count,3)

    @patch("listening.httpx.Client.post")
    def test_keep_valid_pairs_when_one_translation_is_missing(self, model):
        response=reply()
        lines=json.loads(response.json()["message"]["content"])["lines"]
        lines[0]["zh"]="untranslated"
        model.return_value=httpx.Response(200,request=response.request,
            json={"message":{"content":json.dumps({"lines":lines})}})
        draft=self.post(extended=True).json()
        self.assertEqual(draft["status"],"continue")
        self.assertEqual(len(draft["lines"]),1)
        self.assertEqual(draft["metrics"]["total"],10)

    def test_country_dialogue_templates(self):
        sentences = ["Je lui demande s'il a des amis en Italie.",
                     "Il dit qu'il a un ami italien qui parle italien.",
                     "Je lui demande s'il a des amis en Suisse.",
                     "Il dit qu'il a un ami suisse qui parle suisse.",
                     "Je lui demande s'il a des amis en Belgique.",
                     "Il dit qu'il a un ami belge qui parle belge.",
                     "Nous quittons le café pour prendre le métro."]
        rows=[dict(fr=s,zh=str(i)) for i,s in enumerate(sentences)]
        response=self.client.post('/listening/trim',json=dict(lines=rows,known=['nous']))
        result=response.json()
        self.assertEqual([r[1] for r in result['lines']],['0','1','6'])
        self.assertEqual(result['metrics']['hits'],1)
