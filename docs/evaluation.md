# Evaluation and reproduction

## Teacher checks

Run `PYTHONPATH=. .venv/bin/python tests/run_teacher.py` with Node, Playwright, Chrome and an authorized local course. Set `PARLEO_EVAL_COURSE` to the course directory if needed. The runner binds to loopback on disposable ports and uses temporary accounts and databases. Screens are written under ignored `private/teacher-qa/`. Word lookups and grammar checks use local fixtures. The article, speech recognition and free-form side reply in these scenarios are simulated. They test routing and persistence, not speech or model quality.

The five suites cover the homepage at seven widths, topic changes, restart and saved articles, detachable context with dictation, and the submission boundary. Run `node tests/teacher-core.test.cjs` separately for deterministic routing and exposure. Keep the Python synchronization conflict tests in the release gate.

## Local checks

Run the Python suite, JavaScript unit tests and offline demos listed in README.md. Check syntax with node --check on each web script and CommonJS test. Use a clean browser context to avoid changing learner state.

The browser tests require the study server at 127.0.0.1:8765, Chrome and Playwright available to Node. The test browser is muted. Run each test with node. Run live model tests sequentially to avoid contention for the single writing slot and local inference server.

| Test | Input and expected behavior |
| --- | --- |
| tests/book.browser.cjs | Local notes, reload, fill-in questions, lesson isolation and bilingual labels |
| tests/catalog.browser.cjs | Private volume catalog, lesson switching and progress persistence |
| tests/language.test.cjs | Locale changes, saved input and mobile layout |
| tests/layout.browser.cjs | Four panels in two languages at 320, 375, 390, 768 and 1280 pixels |
| tests/progress.browser.cjs | Private catalog plus simulated continuation, interruption and unmet targets |
| tests/reader.browser.cjs | Local speech, IPA, translation and an optional path to a PNG or JPEG containing Bonjour |
| tests/repetition.browser.cjs | Simulated speech failure, local retry, repeated question filtering and restoration |
| tests/voices.browser.cjs | Mocked cloud availability, consent and provider errors |
| tests/listening.browser.cjs | Local Qwen and Thomas, a generated short story and playback |
| tests/long_player.browser.cjs | A local private/long-test.json created by tests/long_live.py |

Run .venv/bin/python -u tests/long_live.py with the local model and private course fixture installed. It writes private/long-checkpoint.json and private/long-test.json relative to the current working directory. Use a separate temporary working directory with a private subdirectory to preserve previous files. Run the long player test from that same working directory using the absolute path to the script.

## Acceptance criteria and future experiments

- Check 19/20 and 18/19 against 95%. Count repeated unfamiliar tokens separately from distinct forms. Reject empty input. Do not mutate the known set or silently relax thresholds.
- Compare single-pass prompting with up to three validated attempts on a fixed model and vocabulary snapshot. Plan twenty independent prompts covering daily life, basketball, fitness, music and travel. Include failures in the denominator. Report first and final pass rates, target hits, coverage, attempts, latency and cost. Separate simulations from live measurements. Review grammar and naturalness manually.
- Audit human recordings for jeudi, journal, chat, pain, main, train, face, attention, jeune, jeûne and nœud. Track mismatches separately from missing audio. Test wrong languages and incomplete attribution.
- Measure three repetitions and a 1.5-second gap on real hardware. Test pausing during gaps and screen locking. Muted automation cannot establish perceived speech quality.
- For future dialogue, check explicit submission, pauses, French-only speech, transcript editing and delayed correction. Verify event deduplication and learner isolation. Track exposure time independently of comprehension and next-day performance on unseen material.
