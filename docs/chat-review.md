# Chat P0 review

## Evidence and reproducibility

Run the local study server on its original loopback origin with Ollama serving qwen3.5:9b. Use Chrome and Playwright in throwaway contexts. The private OCR cache must match the installed first volume. No browser test needs the learner's profile. Never run real generation suites concurrently. Keep private text and derived data out of Git.

- Run `.venv/bin/python -m unittest discover -s tests` and `node --check` on all web scripts and test scripts. Run `node tests/NAME.test.cjs` for book, slides, grounding and intents.
- Run `node tests/NAME.browser.cjs` for chat, actions, history, recovery, controls and tabs. Use `LIVE=1` with chat and actions for real model requests. Run course_live separately with the private edition installed.
- Repeat the browser suites for book, catalog, references, layout, progress, repetition, voices, listening and reader, plus language.test.cjs. References and the expanded catalog checks belong to the pre-existing uncommitted media changes. The reader suite accepts an optional local image argument.
- Run tests/long_live.py in a fresh working directory containing an empty private directory, then tests/long_player.browser.cjs from that directory. Use absolute script paths. No cloud provider is needed.

## Independent read-only reviews

| Priority | Reproduction and previous result | Correction and regression |
| --- | --- | --- |
| High | Ambiguous volumes returned the first match. Phonetics could resolve to regular lessons. Chinese page requests and missing workbook text could return other evidence. | Reject collisions, parse phonetic and page references, filter the requested source. Python tutor tests and grounding.test cover these cases. |
| High | The English dialogue starter opened plain chat. Feature questions could start generation. Spelled lengths could select the default. Free conversions inherited the current book. | Explicit intent and length checks, preserved free scope. Verified with intents.test, actions and controls. |
| High | A role instruction was included in speech and a model response could supply both turns. | Keep the setup separate and validate one French turn. Verified with mocked multiline rejection and live role-play. |
| High | Failed manual publication lost the long draft. The old forget control deleted without confirmation. Resume could reset the playback offset. | Publish first, confirm deletion and preserve the offset through loading. Verified with recovery, listening and history. |
| Medium | Changing lesson during a draft changed its archive destination. Retrying a previous request cleared unsent text. | Snapshot lesson at submission and clear only the submitted text. Verified with recovery and actions. |
| High | A French word starting with an English save verb changed membership. A second tab could replace a newer vocabulary snapshot. | Require a command boundary and merge with the latest stored entries. Verified independently with pure functions and in Chrome with tabs.browser. Truly simultaneous writes are outside this sequential test. |

## Quality observations

The initial conversion sometimes copied narration. The conversion prompt now uses ordered scene vocabulary, and validation rejects substantial verbatim overlap before publishing. The article and dialogue are original practice linked to vocabulary, never textbook quotations. Search and chapter evidence use stored excerpts. OCR errors, missing context and paraphrasing can still affect usefulness. The model can repeat ideas, use awkward phrasing or miss a target. A failed target remains visible. Automated checks do not grade French proficiency or guarantee grammatical accuracy.

Playback checks were muted. No subjective audio rating was assigned. Model busy, quota exhaustion, delayed replies and duplicate lesson numbers were injected test conditions. Local histories are scoped to a browser profile and origin. Results and sensitive material remain outside the repository.
