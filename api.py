from uuid import uuid4
from playback import MockTTS, PlaylistRequest, build_tracks
import os
from typing import Literal
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from coverage_demo import normalize
from story import Name, StoryRequest, build_graph, run_story
from pronunciation import PronunciationTool
from qwen import GenerationError, configured_generator


class Lesson(BaseModel):
    lesson_id: Name
    known_forms: list[Name] = Field(min_length=1)


def create_app(*, simulated_qwen=None):
    app = FastAPI(title="Parléo")
    if simulated_qwen is None:
        source, generate = configured_generator()
    else:
        source, generate = "qwen_simulated", simulated_qwen
    graph = build_graph(generate)
    lessons = {}
    ready_stories = {}
    lock = Lock()

    pronunciation = PronunciationTool(user_agent=os.getenv("PARLEO_WIKIMEDIA_USER_AGENT", ""))

    @app.get("/v1/pronunciations")
    def lookup_pronunciation(word: str, lang: Literal["fr"] = "fr", sense: Name | None = None):
        try:
            return pronunciation(word, sense)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc

    @app.post("/v1/vocabulary/import")
    def import_lesson(lesson: Lesson):
        added, duplicates = [], []
        with lock:
            forms = lessons.setdefault(lesson.lesson_id, set())
            for word in map(normalize, lesson.known_forms):
                (duplicates if word in forms else added).append(word)
                forms.add(word)
            return dict(added=added, duplicates=duplicates, known_forms=sorted(forms))

    path = Path(__file__).parent / "fixtures" / "lesson.json"
    import_lesson(Lesson.model_validate_json(path.read_bytes()))

    @app.post("/v1/stories")
    def story(request: StoryRequest):
        with lock:
            missing = sorted(set(request.lesson_ids) - lessons.keys())
            if missing:
                raise HTTPException(404, detail={"missing_lessons": missing})
            known = frozenset().union(*(lessons[key] for key in request.lesson_ids))
        if source == "mock" and request.topic != "basket":
            raise HTTPException(422, "Mock only supports basket")
        try:
            result = run_story(graph, request, known)
        except GenerationError as exc:
            raise HTTPException(exc.status, detail={"source": source, "code": exc.code}) from None
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        result.pop("known")
        if result["status"] == "ready":
            story_id = uuid4()
            with lock:
                if len(ready_stories) >= 100:
                    ready_stories.pop(next(iter(ready_stories)))
                ready_stories[story_id] = tuple(result["sentences"])
            result["story_id"] = story_id
        return dict(source=source, matching="surface_forms",
                    unverified=["grammar", "level"], **result)

    @app.post("/v1/playlists")
    def playlist(options: PlaylistRequest):
        with lock:
            sentences = ready_stories.get(options.story_id)
        if not sentences:
            raise HTTPException(404, "Ready story unavailable")
        tracks = build_tracks(sentences, options, MockTTS())
        return dict(story_id=options.story_id, story_source=source, source="mock_tts",
                    simulated=True, locale="fr-FR", speed=options.speed, tracks=tracks,
                    estimated_ms=sum(t.duration_ms + t.gap_after_ms for t in tracks))

    return app


app = create_app()
