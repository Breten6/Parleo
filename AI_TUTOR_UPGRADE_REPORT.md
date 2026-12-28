# Parléo AI Tutor upgrade · pre-release evaluation

For the subsequent deployment and production checks, see [release status](STATUS.md).

Branch `upgrade/ai-tutor` started at `5d7d11c` in a separate worktree. This is a local preview. The original checkout and production service stayed in place. No migration, real account test, private file upload, paid API call, deployment, push or merge was part of this upgrade.

## Learning workflows verified

| Scenario | Result and boundaries |
| --- | --- |
| Ask Chat for aller | Start opens one question. Answering vas for je shows je vais and identifies tu. An error and an assisted answer extended six prompts to eight. The completed session retained 4 independent successes out of 6, one assisted success and one error. A next-day clock check scheduled targeted practice. |
| Workbook follow-up | After an unrelated aller request, workbook print 7, PDF 10, exercise 2 stayed pinned through a request for detail, item 2 and an English explanation. The third follow-up offered an original agreement exercise. Book only suppressed this extension. The verified exercise set is narrow. |
| New lesson words to listening | The U1 L3 request carried 31 new entries. A final short local Qwen run took 17.275 s, returned 44 French tokens and included the required target. 20/44 tokens matched selected surface forms. Seven distinct forms fell outside the selected forms, targets and basic function list. Chrome played simulated audio, opened a word, checked dictation, scheduled one missed word for the next day, opened translation matching and passed that word into a new listening task. A1 is the requested style. Vocabulary metrics do not certify CEFR level. |
| Pause, close and return | A second invitation account had no tutorial records. A new browser context signed back in as the original temporary account and resumed question 3 of 8. A separate Chat test resumed after refresh, listed the recorded error and verified isolation in a new conversation. Wait for sync before changing devices. |
| Five-minute plan | Start today's session opens five prompts with no extra configuration. The test skipped all five and checked that none was graded. The duration is a planning estimate. Timed completion by a human was not measured. |

## Changes and measurements

| Before or reported symptom | Current check |
| --- | --- |
| A one-word filter could start 20 unrelated reviews | AGE found âge and Due here showed one. Only that item opened. Checked rows remain confined to the filter. Global review links to Today. |
| Today to Chat could show the oldest message | With 90 synthetic messages, first entry landed within 5 px of the end. A user scroll position of 344 px returned within 3 px. Older turns load incrementally. |
| All lesson launches sent 84 entries | Chrome checked current 32, new 31, repeated 1, cumulative 84 and custom 2. A unit option is also present. Target and outside-form reporting stays separate from known-form coverage. |
| Accent-sensitive lookup and crowded mobile Words | Folded case, accent and apostrophe search, five verb families and exact-match priority. On a 390 px viewport, a real term appeared before y=610. Advanced controls collapse and bulk controls follow selection. Dictation still distinguishes accents. |
| Repeated work during search | On this branch before and after the final search optimization, 20 input events with 90 long messages went from 220 to 20 history reads. Median synchronous input handler time changed from 1.4 to 0.5 ms in two local runs. These measurements exclude layout, paint and network. |

Today includes replacement, duration, rationale, resume, memory inspection and grammar. The grammar library has 21 authored prompts and five present-tense paradigms with masked forms. Search by topic or example. Related vocabulary is a heuristic. A separate Chat search recognizes selected grammar headings from local textbook OCR. The first three unit-one lessons returned print pages 24, 27 and 32. Reader links a sentence to a grammar or pronunciation prompt, offers dictation and uses available bilingual lines for matching. Discussion prompts are editable before sending.

## Agent and data boundaries

See [architecture](docs/architecture.md). Natural-language commands route to a small set of local actions. Model calls are reserved for explanation or generation. The current workbook task, quotation and active thread constrain follow-ups. The checked engine handles grading, version checks, feedback and review scheduling. A repeated event with the same version is ignored. Multiple error days are required for a recurring pattern. Skill evidence includes spelling, recognition, listening and grammar. Open answers outside accepted forms can remain ungraded. Legacy word states remain user-controlled.

Preferences and tutorial records reuse the account history table. No schema change or production database access was needed. Notes and preferences can be edited. Sessions can be deleted. Historical answers are retained as submitted until deletion. The client refuses to overwrite unreadable storage. The server permits a newer snapshot after an overlapping upload only when it preserves the saved prefix. Divergent device answers still need a conflict viewer.

## Evaluation

The deterministic test in `tests/teaching.test.cjs` ran 99 labeled checks. Fixtures include multilingual prompts, synthetic sources, transcripts and a controlled clock. These counts measure selected rules in isolation, not end-to-end model accuracy.

| Family | Result |
| --- | --- |
| Intent | 15/15 |
| Study tool choice, including abstention | 18/18 |
| Locator, column and exercise retrieval | 16/16 |
| Context retention and reset | 16/16 |
| Grading | 15/15 |
| False independent errors | 0/10 negative cases |
| Isolation checks | 3/3 |
| Personalization and scheduling | 6/6 |

No model calls in this set. Measured median 0.024 ms and p95 0.339 ms per pure function check. The false-error rate covers derived error evidence only. The account and database boundaries were separately exercised with disposable accounts. Real local textbook tests checked P31 left 19 and right 18 entries, P7 exercises 1 and 2, missing pages, original PDF ranges, answer links and a local catalog with 188 tracks. No claim of full-book transcription accuracy.

### Real local endpoint

The final run of `tests/local_tutor_eval.py` used the FastAPI test client with real Ollama and no learner account. Seven response checks passed. Four invoked qwen3:4b once each. Three used checked age or conjugation rules and made zero model calls. Timing includes prompt preparation and validation. Endpoints used by separate browser tests are excluded.

| Prompt family | Calls | Seconds |
| --- | ---: | ---: |
| bon and bien | 1 | 2.21 |
| Guided age question | 0 | <0.01 |
| Follow-up about nous | 0 | <0.01 |
| Age correction | 0 | <0.01 |
| Gender of maison | 1 | 1.07 |
| Meaning of un livre | 1 | 2.01 |
| Guided negation | 1 | 1.00 |

The four model-backed requests averaged 1.57 s. Guided negation may replace a poor model output with a checked prompt. These are final application responses. The initial four-case run passed loose keyword checks but manual inspection found leaked answers, an age explanation blaming plurals and a generic pronoun definition. Intermediate guided negation leaked the rule and later asked an irrelevant subject question. Tightened checks and added bounded teaching paths. Across four diagnostic runs there were 25 endpoint samples and 16 model calls. They used evolving criteria, so their scores are not pooled. New model runs can vary.

## Regression and reproduction

- `python -m unittest discover -s tests` passed all 78 tests in 13.042 s on the final Python run.
- Eight Node-only `tests/*.test.cjs` files plus `node tests/gateway.test.mjs` and `node tests/showcase/service.mjs` passed. The separate `language.test.cjs` ran with Chrome.
- 44 local `*.browser.cjs` scripts and `language.test.cjs` passed across iterative runs. The online script was intentionally excluded. Changed paths were rerun after fixes. This was not one uninterrupted run against the final commit.
- The Chrome matrix covered 320, 375, 390, 430, 768, 1280 and 1440 px, two UI languages, six views and both themes, totaling 168 checks. It also exercised offline editing and reopening. Other scripts covered blocked storage, failed saves, interrupted generation, tabs, history sync, isolation, 1,010-word playback, cloud consent and caching with simulated responses. Local Thomas playback was muted. No physical phone, live Google billing or subjective audio quality test.
- Early failures included a missing ignored long-player fixture, account sync timing, a synthetic click outside the visible text, storage denial and a script-order race during hydration. Restored the isolated fixture, used a visible browser click and fixed storage and load order. The original account check passed on rerun without increasing its timeout. Intermittent timing risk remains.

Run from the worktree using Python 3.13 with dependencies installed, Node 24, Playwright, Chrome and a local Ollama instance serving qwen3:4b. This Mac has an ignored local test harness in the worktree. It starts fresh servers with temporary SQLite databases and substitutes unused loopback ports. It expects local textbook files in the parent private directory, synthetic fixtures and an existing local runtime. No private fixture is in Git.

~~~sh
export PYTHONPATH=.
.venv/bin/python -m unittest discover -s tests
node tests/teaching.test.cjs
.venv/bin/python tests/local_tutor_eval.py
# On the configured development Mac with the virtual environment active
python private/qa.py selection focus continuity studytools transfer matrix search_perf
~~~

Browser fixtures use disposable accounts and simulated Google speech. Logs and screenshots stay in ignored local storage. Review `private/screens/` for filter, longchat, plan, error, summary, focus, overview, tools, transfer and miss images. The isolated preview also passed login, Google disabled, a workbook PDF range and guided workbook checks.

## Preview

From the development worktree run the following command. The parent directory is the local material directory in this checkout only.

~~~sh
PYTHONPATH=. .venv/bin/python tests/tutor_preview.py --course-root ..
~~~

Choose a temporary password in the terminal. Use a fresh private browser window at [Today](http://127.0.0.1:18769/#today), sign in as `preview` and choose Thomas in Reader. Google credentials are removed from the preview process. The temporary database expires when the server exits. Close the private window after testing. The real account password is unrelated to this preview. An independent checkout can omit the course argument. See [README](README.md) for environment setup.

## Commits

| Commit | Scope |
| --- | --- |
| f8dfa85 | Five reported UX and scope problems |
| e1c2ad5 | Versioned practice, daily recommendations, evidence and grammar |
| daa7aa9 | Workbook context and original related exercises |
| 2b0d294 | Reader and listening practice, targeted dictation review |
| a066799 | Thread-specific actions, local model guidance and evaluation |
| 1d9614a | Protection against overlapping tutorial uploads |
| f208e52 | Book-only limits and deterministic evaluation |
| afbc99b | Grammar headings, studied vocabulary and mistake listening |
| 2b79965 | Search performance and script ordering |
| 9fcfedf | Isolated local preview |

## Remaining work and rollout

1. Expand checked workbook layouts, OCR cleanup, grammar patterns and page-to-audio alignment. Summary detection currently scans up to eight lessons, with a limited set of recognized headings. Exercise-specific help is strongest for the verified P7 set.
2. Extend the five verb families and practice types. Translation matching is a limited comprehension exercise. Free production, conversational correction timing, adaptive role-play across all requested settings and a comprehensive exam remain incomplete. Profile interests and long-term goals do not yet determine an entire syllabus.
3. Add a divergent-answer recovery UI, stronger cross-device scheduling and a further reduction in large-history rendering work. Today estimates prompt count rather than elapsed minutes. Some older exercises still use the legacy review path.
4. Test on real Safari and Chrome phones and review voice quality, background playback and French variants. Recheck on a private staging origin with production-like latency. Back up learning data before any future migration, verify invitation and session boundaries and request explicit release approval. Keep a rollback to the previously deployed build. No production changes are required to inspect this preview.
