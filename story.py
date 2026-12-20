from typing import Annotated, Literal, Protocol, TypedDict

from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel, ConfigDict, Field, PositiveInt, StringConstraints, model_validator

from coverage_demo import measure, normalize, tokenize

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
MAX_ATTEMPTS = 3


class StoryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    lesson_ids: tuple[Name, ...] = Field(min_length=1)
    topic: Name
    level: Name = "A1"
    grammar: tuple[Name, ...] = ("present",)
    target_lemmas: tuple[Name, ...] = ()
    min_coverage: float = Field(default=.95, ge=0, le=1)
    max_new_lemmas: int = Field(default=3, ge=0)
    word_count: tuple[PositiveInt, PositiveInt] = (60, 100)

    @model_validator(mode="after")
    def check_length(self):
        if self.word_count[0] > self.word_count[1]:
            raise ValueError("Invalid word count range")
        return self


def check_plan(request: StoryRequest, known: frozenset[str]):
    targets = set(map(normalize, request.target_lemmas))
    new = len(targets - known)
    limit = request.word_count[1]
    if (len(targets) > limit or new > request.max_new_lemmas
            or (limit - new) / limit < request.min_coverage):
        raise ValueError("Reduce required targets or adjust length and vocabulary limits")


class Generator(Protocol):
    def __call__(self, request: StoryRequest, known: frozenset[str],
                 feedback: tuple[str, ...]) -> tuple[str, ...]: ...


def mock_generator(request, known, feedback):
    title = "Basket" if feedback else "Basket Magazine International"
    return ("Jeudi matin, je prends le train.", "Il fait chaud.",
            "Je porte un chapeau noir.", f"À midi, je lis le journal « {title} ».")


class State(TypedDict):
    request: StoryRequest
    known: frozenset[str]
    attempt: int
    sentences: tuple[str, ...]
    violations: tuple[str, ...]
    metrics: dict
    status: Literal["retry", "ready", "needs_revision"]
    history: list[dict]


def validate(state: State):
    request = state["request"]
    text = " ".join(state["sentences"])
    tokens = tokenize(text)
    errors = []
    metrics = {}
    if not tokens or any(not tokenize(s) for s in state["sentences"]):
        errors.append("Empty draft or sentence")
    if tokens:
        metrics = measure(text, sorted(state["known"]))
        unknown = metrics["unknown_forms"]
        targets = set(map(normalize, request.target_lemmas))
        missing = sorted(targets.difference(tokens))
        metrics.update(known_forms=sorted(state["known"].intersection(tokens)),
                       target_hit_rate=(len(targets)-len(missing))/len(targets) if targets else None,
                       missing_targets=missing)
        if missing:
            errors.append(f"Missing targets: {missing}")
        if not request.word_count[0] <= len(tokens) <= request.word_count[1]:
            errors.append(f"Length {len(tokens)} outside {request.word_count}")
        if metrics["coverage"] < request.min_coverage:
            errors.append(f"Coverage below {request.min_coverage}, unknown: {unknown}")
        if len(unknown) > request.max_new_lemmas:
            errors.append(f"Too many new forms: {unknown}")
    status = "ready"
    if errors:
        status = "retry" if state["attempt"] < MAX_ATTEMPTS else "needs_revision"
    entry = dict(attempt=state["attempt"], status=status, violations=errors, metrics=metrics)
    return {"metrics": metrics, "violations": tuple(errors), "status": status,
            "history": [*state["history"], entry]}


def build_graph(generate: Generator):
    def draft(state: State):
        sentences = generate(state["request"], state["known"], state["violations"])
        return {"attempt": state["attempt"] + 1, "sentences": sentences}

    graph = StateGraph(State)
    graph.add_node("draft", draft)
    graph.add_node("validate", validate)
    graph.add_edge(START, "draft")
    graph.add_edge("draft", "validate")
    graph.add_conditional_edges("validate", lambda state: state["status"],
                                {"retry": "draft", "ready": END, "needs_revision": END})
    return graph.compile()


def run_story(graph, request, known):
    check_plan(request, known)
    return graph.invoke(dict(request=request, known=known, attempt=0, violations=(), history=[]))
