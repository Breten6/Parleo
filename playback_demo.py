"""Run the offline story-to-playlist scenario without opening a port."""
import os

from fastapi.testclient import TestClient

from playback import Player, Track


def main():
    os.environ["PARLEO_PROVIDER"] = "mock"
    from api import app

    with TestClient(app) as client:
        story = client.post("/v1/stories", json={
            "lesson_ids": ["demo"], "topic": "basket", "word_count": [20, 30]
        }).raise_for_status().json()
        playlist = client.post("/v1/playlists", json={
            "story_id": story["story_id"], "repeat": 3, "gap_ms": 1500, "speed": 0.75
        }).raise_for_status().json()
    player = Player([Track(**track) for track in playlist["tracks"]])
    print("SIMULATION ONLY | fr-FR | 0.75x | no audio")
    while player.phase != "finished":
        track = player.tracks[player.index]
        print(f"{player.now:5} ms | {player.phase:7} | {track.sentence_index + 1}.{track.repetition}")
        player.advance(player.remaining)
    print(f"{player.now} ms | finished")


if __name__ == "__main__":
    main()
