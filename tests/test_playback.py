import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

from playback import Player, Track

with patch.dict("os.environ", PARLEO_PROVIDER="mock"):
    from api import create_app


class PlaybackTests(unittest.TestCase):
    def setUp(self):
        self.player = Player([Track(0, 1, "a", 1000, 1500), Track(0, 2, "a", 1000, 0)])

    def test_gap_starts_on_completion(self):
        p = self.player
        p.advance(200)
        p.completed(p.token)
        p.advance(1499)
        self.assertEqual((p.phase, p.remaining), ("waiting", 1))
        p.advance(1)
        self.assertEqual((p.phase, p.index), ("playing", 1))
        p.advance(1000)
        self.assertEqual((p.phase, p.now), ("finished", 2700))

    def test_pause_invalidates_timer(self):
        p = self.player
        p.advance(1400)
        old = p.token
        p.pause()
        p.advance(5000)
        p.resume()
        p.gap_elapsed(old)
        self.assertEqual((p.phase, p.remaining), ("waiting", 1100))
        p.advance(1100)
        self.assertEqual(p.index, 1)

    def test_cancel_and_skip(self):
        p = self.player
        old = p.token
        p.pause()
        p.skip()
        self.assertEqual(p.phase, "paused")
        p.resume()
        p.completed(old)
        self.assertEqual(p.phase, "playing")
        p.cancel()
        p.advance(5000)
        self.assertEqual(p.phase, "cancelled")

    def test_cancel_during_gap(self):
        p = self.player
        p.advance(1000)
        token = p.token
        p.cancel()
        p.gap_elapsed(token)
        self.assertEqual((p.phase, p.index), ("cancelled", 0))


@patch.dict("os.environ", PARLEO_PROVIDER="mock")
class PlaylistTests(unittest.TestCase):
    def test_story_to_queue(self):
        with TestClient(create_app()) as client:
            story = client.post("/v1/stories", json=dict(lesson_ids=["demo"], topic="basket",
                                                        word_count=[20, 30])).json()
            request = dict(story_id=story["story_id"], repeat=3, gap_ms=1500, speed=0.75)
            data = client.post("/v1/playlists", json=request).json()
            self.assertTrue(data["simulated"])
            tracks = [Track(**row) for row in data["tracks"]]
            self.assertEqual(len(tracks), 12)
            self.assertEqual(len({t.ref for t in tracks}), 4)
            self.assertEqual(data["estimated_ms"], 50100)
            player = Player(tracks)
            player.advance(data["estimated_ms"] - 1)
            self.assertEqual(player.phase, "playing")
            player.advance(1)
            self.assertEqual(player.phase, "finished")
            for invalid in [dict(gap_ms=499), dict(speed=2), dict(repeat=11), dict(status="ready")]:
                self.assertEqual(client.post("/v1/playlists", json=request | invalid).status_code, 422)

    @patch("api.MockTTS.synthesize")
    def test_failed_story_never_synthesized(self, synthesize):
        with TestClient(create_app()) as client:
            story = client.post("/v1/stories", json=dict(lesson_ids=["demo"], topic="basket",
                                                        max_new_lemmas=0)).json()
            self.assertEqual(story["status"], "needs_revision")
            self.assertNotIn("story_id", story)
            self.assertEqual(client.post("/v1/playlists", json={"story_id":str(uuid4())}).status_code, 404)
            synthesize.assert_not_called()
