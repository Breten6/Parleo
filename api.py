from pathlib import Path
from threading import Lock

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from coverage_demo import normalize
from story import Name, StoryRequest, build_graph, mock_generator, run_story


class Lesson(BaseModel):
    lesson_id: Name
    known_forms: list[Name] = Field(min_length=1)


def create_app():
    app = FastAPI(title="Parléo offline demo")
    graph = build_graph(mock_generator)
    lessons = {}
    lock = Lock()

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
        if request.topic != "basket":
            raise HTTPException(422, "Mock only supports basket")
        try:
            result = run_story(graph, request, known)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        result.pop("known")
        return dict(source="mock", matching="surface_forms",
                    unverified=["grammar", "level"], **result)

    return app


app = create_app()
