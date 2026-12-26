# Parléo development status

## v0.1.0-snapshot

This private source snapshot preserves the existing application and tests. No business logic was refactored for the snapshot. Developer documentation is in English. Localized interface text, model instructions for Chinese output, French examples and multilingual test data remain intact. Local source materials, learner state, databases, cloud credentials, generated audio, dependencies and build outputs stay outside Git. A checkout alone does not restore personal data.

## Completed milestones

- The first two milestones introduced the offline coverage baseline, typed FastAPI routes, vocabulary imports, immutable snapshots, a LangGraph draft and validation loop, deterministic repair and exhausted-retry tests. The mock basketball fixture requires an explicit short range.
- The Qwen adapter handles structured responses and diagnostic failures. Tests use mock transport. Cloud generation is separate from the local study server.
- The pronunciation tool evaluates language, form, provenance, license and review metadata. The reader provides external Forvo lookup, local eSpeak NG reference IPA, Chinese translation through local Qwen and optional Thomas speech. Human mode never silently falls back to synthesis.
- The playlist demo simulates time, gaps and repeats without audio devices. The macOS app has a separate browser player. Development audio assets can be regenerated locally. The main UI has no built-in practice section or mandatory quiz.
- Swift Vision supports private classroom image imports. Learners can edit OCR results, select terms, attach material to a lesson and practice fill-in questions. Textbook progression can follow a private first-volume catalog or manual entries. Phonetics and regular lessons remain separate.
- The four panels support bilingual labels, responsive layouts, lesson navigation, word selection and listening. The word bank merges older studied and mastered lists on first use. Subsequent changes persist a single state per form. Course scope includes unmarked entries. Advancing updates the listening context without assigning mastery.
- Optional Google voices cover France and Canada. The two speech panels share the voice selection. Each new synthesis session requires confirmation before cloud transmission. A missing configuration or provider error is explicit.
- Personal listening supports short, standard and extended articles. Free practice is the default. Strict validation is opt-in. Earlier long-form testing exposed a missing-translation failure. Section validation now filters unusable pairs. Paused drafts retain the original vocabulary and course settings. Coverage and missing targets are calculated by code.
- The player opens saved or partial stories immediately. Local speech prefetches the next sentence. Failed lines support retry or skip. Template filtering uses word order, repeated openings and related question and answer pairs. Manual trimming is reversible. A previous 1,010-word, 132-line article was used for playback regression testing.

## Snapshot verification

Run from the repository root with the prerequisites in [evaluation](docs/evaluation.md). The private catalog and local test image are required for full local integration coverage.

| Command or suite | Result |
| --- | --- |
| .venv/bin/python -m unittest discover -s tests | 43 passed |
| node tests/book.test.cjs and node tests/slides.test.cjs | Both passed |
| .venv/bin/python coverage_demo.py and .venv/bin/python playback_demo.py | Both completed successfully |
| node --check on web scripts and CommonJS tests | Passed |
| node tests/book.browser.cjs and node tests/catalog.browser.cjs | Passed |
| node tests/language.test.cjs and node tests/layout.browser.cjs | Passed, including 40 layout combinations |
| node tests/progress.browser.cjs, node tests/repetition.browser.cjs and node tests/voices.browser.cjs | Passed with simulated branches including Google responses |
| node tests/reader.browser.cjs with a private local image | Timed out waiting for translation during concurrent generation. Passed on a sequential rerun including OCR and speech |
| node tests/listening.browser.cjs | Passed with local Qwen and Thomas |
| .venv/bin/python -u tests/long_live.py and node tests/long_player.browser.cjs | Initial HTTP 429 while busy. Retry in an isolated working directory completed 10 sections, 1,028 words and 116 sentence pairs. Muted playback passed |

The baseline had 41 Git status entries including a collapsed web directory. The review expanded the directory, tested ignore rules, checked tracked paths and scanned staged and historical file contents for common credentials, local paths and unexpected binaries. These checks do not guarantee absence of every sensitive string. Earlier commits retain their original author metadata.

## Decisions and remaining work

Keep the study app on loopback, isolate browser storage and do not commit real course materials. Keep cloud use opt-in. Never infer mastery from playback. Re-run live model tests sequentially. The results above are local observations rather than general performance guarantees.

Next priorities are grammatical accuracy, continuity across scenes, false positives when trimming dialogue, and better handling of simultaneous local-model requests. Validate real Google speech and costs only after approval. Test audio quality, background playback and screen locking on physical devices. Human recording audits, conversation, speech recognition, spaced review, cross-device persistence and continuous integration remain open.
