"""Offline sentence synthesis and a deterministic player for queue tests."""
from dataclasses import dataclass
from typing import Literal, Protocol
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field

from coverage_demo import tokenize


class PlaylistRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    story_id: UUID
    repeat: int = Field(default=1, ge=1, le=10, strict=True)
    gap_ms: int = Field(default=1500, ge=500, le=5000, strict=True)
    speed: Literal[0.75, 0.9, 1.0] = 1.0


@dataclass(frozen=True)
class Clip:
    ref: str
    duration_ms: int


class SentenceTTS(Protocol):
    def synthesize(self, sentence: str, locale: str) -> Clip: ...


class MockTTS:
    def synthesize(self, sentence: str, locale: str) -> Clip:
        # Synthetic timing only. No audio file is created.
        return Clip(f"mock://{locale}/{uuid4()}", 400 * len(tokenize(sentence)))


@dataclass(frozen=True)
class Track:
    sentence_index: int
    repetition: int
    ref: str
    duration_ms: int
    gap_after_ms: int


def build_tracks(sentences: tuple[str, ...], options: PlaylistRequest, tts: SentenceTTS):
    tracks = []
    for index, sentence in enumerate(sentences):
        clip = tts.synthesize(sentence, "fr-FR")
        for number in range(1, options.repeat + 1):
            last = index == len(sentences) - 1 and number == options.repeat
            tracks.append(Track(index, number, clip.ref, round(clip.duration_ms / options.speed),
                                0 if last else options.gap_ms))
    return tracks


class Player:
    """Virtual clock in milliseconds. Event tokens invalidate stale callbacks."""

    def __init__(self, tracks: list[Track]):
        if not tracks:
            raise ValueError("Empty queue")
        self.tracks = tuple(tracks)
        self.index = self.now = self.token = 0
        self._enter("playing", tracks[0].duration_ms)

    def _enter(self, phase, remaining=0):
        self.token += 1
        self.phase = phase
        self.remaining = remaining

    def completed(self, token):
        if self.phase != "playing" or token != self.token:
            return
        gap = self.tracks[self.index].gap_after_ms
        if gap:
            self._enter("waiting", gap)
        else:
            self._next()

    def gap_elapsed(self, token):
        if self.phase == "waiting" and token == self.token:
            self._next()

    def _next(self, paused=False):
        self.index += 1
        if self.index == len(self.tracks):
            self._enter("finished")
        else:
            self._enter("playing", self.tracks[self.index].duration_ms)
            if paused:
                self.pause()

    def advance(self, ms: int):
        if ms < 0:
            raise ValueError("Negative time")
        while self.phase in ("playing", "waiting") and ms >= self.remaining:
            ms -= self.remaining
            self.now += self.remaining
            if self.phase == "playing":
                self.completed(self.token)
            else:
                self.gap_elapsed(self.token)
        self.now += ms
        if self.phase in ("playing", "waiting"):
            self.remaining -= ms

    def pause(self):
        if self.phase in ("playing", "waiting"):
            self.saved = self.phase
            self._enter("paused", self.remaining)

    def resume(self):
        if self.phase == "paused":
            self._enter(self.saved, self.remaining)

    def skip(self):
        if self.phase in ("playing", "waiting", "paused"):
            self._next(paused=self.phase == "paused")

    def cancel(self):
        if self.phase not in ("finished", "cancelled"):
            self._enter("cancelled")
