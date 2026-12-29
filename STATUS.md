# Parléo development status

## Production · French explanation audit · v0.1.137

Merged the tested branch into local main at e7f008a with the previous production checkpoint 79d84f2 as first parent. Four local SQLite backups in private/releases/before-explanation-af82b6a passed integrity checks. Restarted the original Mobile.command and Online.command launchers. No gateway configuration, model, quota or permission changes. No GitHub push.

The existing public health endpoint returned v0.1.137 at verification and on three follow-up reads. node tests/online.browser.cjs passed public login UI, mobile layout, anonymous isolation and POST forwarding. The new English and Chinese Chrome exercise passed again on merged main using disposable state. No real learner session was used. The backup comparison preserved existing accounts, languages, learning snapshots, history, images, recordings, speech usage and reminders.

## Explanation audit validation

The candidate at af82b6a passed the [frozen study](evaluation/reasoning/REPORT.md) against both 79d84f2 and 90e39d2. The supported-answer count rose from 19 and 25 to 34 out of 42. The new grammar path checks tense, lemma and person claims. It handles direct tense queries and bounded nonpresent agreement locally. Follow-ups use new contrasts when independently supported. No database migration or training.

- In the isolated worktree, python -m unittest discover -s tests -p 'test_*.py' passed 189 tests. Node ran 17 standalone suites and syntax checks. The disposable Chrome runner passed 11 existing teacher suites, plus the new teacher-inflection.browser.cjs test via run_teacher.check. The additional private browser harness passed language.test, coaching, practice, chat, phrase, context, side and writing.
- Reproduce with python evaluation/reasoning/score.py and PYTHONPATH=. python tests/run_teacher.py using the local course. Remaining gaps include regularity claims, ambiguous mood and omitted explanations. Open generation latency still needs work. Reported measurements exclude browser and network time.
- The original study reports below describe the state at their respective checkpoints.

## Local study · Adaptive teaching and sustained French tutoring

Branch upgrade/teaching-adaptation, based on checkpoint/before-teaching-adaptation at 79d84f2. Production and main remain on v0.1.136. No database changes, training, external inference or deployment. The study used the existing Qwen3.5 9B installation. See the [behavior and retrieval trial](evaluation/adaptation/REPORT.md), [grammar report](evaluation/stability/GRAMMAR.md), [stability report](evaluation/stability/REPORT.md) and [measured intervals](evaluation/stability/MEASUREMENTS.md). Closed demonstrations remain disabled. Retained candidates use conservative rechecking of exercise continuations, bounded cues, learner-level guidance and explicit intent overrides.

- Python passed 181 tests with `python -m unittest discover -s tests -p 'test_*.py'`. All 17 non-browser JavaScript unit scripts under tests passed with Node. The language test runs inside Chrome. Node syntax checks on web/*.js and tests/*.cjs passed.
- `python -u tests/run_teacher.py` passed 11 disposable Chrome suites. The existing private local test adapter `python -u -m private.harness.browser_suite language.test coaching practice chat phrase context side writing` passed eight more. The first additional run exposed a shadowed textbook evidence function. Renaming the local variable restored the old Chat test without changing its assertions. These runs used disposable storage and disabled external providers, before the final backend-only recovery and intent guards. The adapter is local and excluded from Git.
- To reproduce measured output run `python evaluation/adaptation/report.py`, `python evaluation/stability/score.py` and `python evaluation/stability/tables.py`. Use the study reports for the exact runtime commits. Timing includes all retries. Independent human grading of explanations, real learner outcomes, broad regional coverage and long-term personalization efficacy remain unverified.
- Next, validate tense and person claims in generated explanations on fresh blind prompts. Keep release separate until incorrect explanations and tail latency are addressed.

## Production · Playable vocabulary homework · v0.1.136

- Fast-forwarded local main from 824cbcf to 32d7ad0. Restarted Mobile.command and Online.command with the original authentication, gateway and sharing settings. No GitHub push. The four SQLite backups in `private/releases/before-words-20261229-103106/` passed integrity checks. Post-restart comparison preserved accounts, languages, history, snapshots, images, recordings, usage and reminders.
- Rechecked the assignment and ingress unit tests before rollout. Reran the vocabulary Chrome flow on merged main with a disposable account. The public gateway initially returned 503 and timed out during reconnection. After recovery, `node tests/online.browser.cjs` passed login UI, mobile layout, invitation entry, anonymous isolation and POST forwarding. Following one intermittent 503, eight consecutive public GETs to the health and login pages returned 200 with v0.1.136. No signed-in production learning activity.

- Chat and Side Chat display ordered French vocabulary assignments with IPA, Chinese and English meanings, optional practice, explicit save, and playback for individual terms, the term loop or a single example. Existing saved answers are unchanged. Regenerate an old short reply to obtain the new format.
- Reproduce in Chat with `Copy "sur", "sous", "devant", "derrière", "dans", "près de". Write two sentences.` Expect six terms in order, two translated sentences, and no synthesis until playback. The same flow handles Chinese prompts with French guillemets or comma-separated words. Limits are 20 distinct terms and one example per selected term.
- Reviewed entries are local. Missing entries use one bounded local model call. The server owns term alignment and IPA. Unavailable or rejected content is flagged for retry. Model-generated translations still need human judgement. Playback uses the existing voice and recording cache. Forvo mode opens a human recording search.
- Passed `python -m unittest discover -s tests -p 'test_*.py' -v` (173 tests), 16 non-browser Node test files, `node --check` for web JS and test CJS, and `git diff --check`. Ran `python tests/run_teacher.py` with an authorized local course and disposable accounts (10 suites), then reran the vocabulary browser test after strengthening model output checks. The separate local browser harness passed glossary, language.test, chat, phrase, context, side and writing. Tested 320, 375, 390, 430, 768, 1280 and 1440 px, English and Chinese, reload, explicit save as studied, recall and playback controls.
- Tested local Qwen3.5 9B with two unseen groups (umbrella, bicycle, window and orange, apple, strawberry). Thomas returned nonempty WAV audio for all six prepositions and both sentences. Browser cache hits used simulated audio. No live Google synthesis, external Forvo lookup or physical device test. No account migration. Live provider playback on a physical device remains unverified.

## Production · Checked correction explanations · v0.1.135

- Local main fast-forwarded from bf1bbd2 to 9f6ca98. Verified the existing public health endpoint, Chrome login, invite entry point, mobile layout, anonymous isolation and POST forwarding. The four pre-release SQLite backups in private/releases/before-reasons-20261229-082514 passed integrity checks. Compared accounts, language choices, learning snapshots, history, usage, reminders, images and recordings against the backup after restarting Mobile and Online. No missing rows or permission changes. No GitHub push or signed-in production drill.
- Qwen3.5 9B remains frozen. The exported topic classifier at 77cef08 used 1,399 filtered synthetic samples plus 54 anchors. It can request revision but cannot approve a grammatical fact. The training run started at 23:35:46 EST after setup and stopped on schedule at 08:33:32 EST on December 29, 2026. It completed 2,150 blocks, 38,700 replay updates and 2,113 generations with 1,434 accepted. Later checkpoints remain isolated. No private material or student activity was used for training.
- See the [correction report](evaluation/reasons/RESULTS.md) for the first-pass results and limits. Both stored evaluations passed with PYTHONPATH=. python evaluation/reasons/report.py. Joint passes rose from 23 to 70 of 72 and from 9 to 22 of 24. The separate recheck files preserve regressions after correcting French metalanguage, exceptional plurals and example routing. PYTHONPATH=. python evaluation/reasons/contrast.py caught 24 false explanations and 18 unrelated ones in 24 development triples. No valid explanation in the triples was blocked.
- The isolated checkout passed 165 Python tests via unittest discovery, 16 Node unit scripts, JavaScript syntax and git diff checks. PYTHONPATH=. python tests/run_teacher.py passed nine disposable Chrome flows, including a deliberately delayed language save, rollback and follow-ups after reload. This fixes the initial memory test failure from a request using the old locale. The separate local browser harness passed coaching, practice, studytools, chat, side, phrase, context, language.test, continuity, focus, references and writing. The 450 skill probes retained 438 passes and the 900 tool probes retained 895. No paid voice or physical-device validation.
- Next collect independently graded paraphrases, particularly multi-error submissions, topic shifts and distracting explanations that share vocabulary with the correct topic. Do not promote further classifier updates without fresh acceptance tests.

## Production · Guided lessons and course exams · v0.1.127

- Fast-forwarded local main from 508a985 to 0283a03 after release checks. Four online SQLite backups under private/releases/before-course-20261228-231614 passed integrity checks. Restarted the existing Mobile and Online launchers. Public health reported v0.1.127. The public Chrome login and anonymous isolation smoke test passed, including POST forwarding. An unauthenticated course-map request returned 401. Preserved rows verified for accounts, languages, learning snapshots, history, recordings, images, usage and reminders. No database migration or permission changes. No GitHub push.
- Time-aware Chat plans, lesson navigation, local course map and self-assessments use existing saved learning records. Unassisted mistakes on separate days support focused testing. Unresolved exam misses can return on later days. Exam review is unscored. A paused session can coexist with a delayed retest. Practice notes for interview rehearsals are optional and ungraded. Use the examples in README.md.
- The authorized local edition linked 40 lessons, 1,147 lesson term entries, 1,515 indexed excerpts, 223 grammar matches, 180 assigned tracks and 274 exercises across 91 workbook pages. Three term lists have reviewed status. Coverage counts include repeated terms. Matches and OCR require checking against linked pages.
- See [the 1,000-case report](evaluation/course/RESULTS.md). 847 to 987 passes overall, including 82 to 92 complete replies out of 100 and 765 to 895 tool checks out of 900. The model-call subset has higher p95. The long tail, four remaining incorrect claims, four incomplete replies and five tool misses need follow-up. Retain Qwen3.5 9B. The next evaluation should use an external blind reviewer and new natural conversations.
- In the isolated checkout with the local edition, Python unittest discovery passed 156 tests. All 16 Node unit scripts passed, excluding language.test.cjs which ran in Chrome. JavaScript syntax and diff checks passed. The earlier 450 component probes retained all 438 previous passes. Use python evaluation/course/report.py with the fresh skills output to reproduce the comparison.
- PYTHONPATH=. python tests/run_teacher.py passed all eight Chrome flows after fixes for the load order, a lost contraction anchor and retest priority. The course flow checks 60 assembled papers, seven widths from 320 through 1440, both UI languages, network retry, lesson previews, oral and listening tasks, answer restoration, submissions and delayed retests. The separate disposable harness passed coaching, practice, studytools, chat, side, phrase, context, language.test, continuity, focus, references, scope, reading-list, writing, lookup and chat-images across this iteration. The lookup regression now checks both phrase headings and ordinary messages. QA used test accounts and simulated or disabled external speech. No signed-in production drill, paid synthesis or physical mobile test.

## Production · Teacher memory and continuity · v0.1.117

- Deployed aa97d93 from 77aa009 via a fast-forward on main after the paired and regression gates passed. Backed up all three current SQLite databases under private/releases/before-memory-20261228-222452 and verified their integrity. Restarted the existing Mobile and Online launchers. The public health endpoint reported v0.1.117. The backup comparison preserved accounts, snapshots, history, language choices, recordings, usage and reminders. The public Chrome smoke test passed login rendering, mobile layout, anonymous isolation and POST forwarding. Authenticated QA used disposable profiles locally. No GitHub push.

- Added a reasoned Chat plan and a cross-session weakness view. Scheduling combines retained structured Chat terms, saved vocabulary, the active lesson, legacy cards and submitted practice. A repeated error day counts once. Mastery remains explicit. No schema changes or new external calls.
- The discussion boundary now follows topic resets, fresh screenshots, quoted text and tool history. A test caught over-filtering of a quote sent from Side Chat. The corrected path retains the immediately matching source and passed the original regression. A verified form can carry its subject, tense, lemma and safe complement through another edit.
- See [paired evaluation](evaluation/memory/RESULTS.md). Run `python evaluation/memory/report.py` for the 36 responses and 12 memory checks. With the project environment, `python -m unittest discover -s tests -p 'test_*.py' -v` passed 151 tests. The 15 Node unit scripts passed. Syntax checks on web scripts and CJS tests and diff checks passed. `python evaluation/skills.py . private/new-skills.jsonl` matched the previous 438/450 case by case.
- `PYTHONPATH=. python tests/run_teacher.py` passed seven Chrome flows including home layout at seven widths and the new plan at 320, 390 and 1280 px. The disposable browser harness also passed coaching, practice, studytools, chat, side, phrase, context, language.test, continuity, focus, references and chat-images across the iteration. Repeated side, context, continuity, practice, chat and phrase on the final candidate. No paid speech or production learner writes in QA.
- Next test long natural conversations with ambiguous pronouns, per-skill retention and mixed time zones. This run did not measure learning gains, real device sync under concurrent edits or arbitrary grammar explanations.

## Production · v0.1.111 · Teacher evaluation and Chat routing

- Fast-forwarded local main from 1a9ba74 to 18c6899 after the measured gates and regressions passed. Restarted the existing Mobile.command and Online.command launchers. Public health returned v0.1.111. The anonymous Chrome smoke test passed for mobile login, access isolation and POST forwarding. Signed-in workflows ran only on isolated temporary accounts. No production learner activity was generated.
- Created verified SQLite backups locally in `private/releases/before-eval-20261228-215926/`. Post-restart comparison preserved the original account, history, snapshot, language, recording, usage and reminder rows. Gateway and access settings were unchanged. No GitHub push in this release.

- Preserved Qwen3.5 9B. Added multilingual intent boundaries, dated archive recall and drill receipts in both chat surfaces, source guards, scoped subject changes, morphology and grammar checks, and allowlisted policy labels in owner diagnostics. No schema changes.
- [Measurement report](evaluation/RESULTS.md) and [method](evaluation/PROTOCOL.md). First and second builds missed separate P95 gates. Final a0c316f passed all three comparisons. Original 450 component decisions improved from 313 to 438. On the new held-out 50 requests, accuracy changed from 35 to 48, false claims from 10 to 1, P95 from 4696 to 3677 ms. Only eight final requests needed Qwen on that set. Those eight had a 3526 ms median versus 3278 ms for the 38 original Qwen requests.
- Run `python -m evaluation.report`, `python -m unittest discover -s tests -p 'test_*.py'`, the Node unit scripts and `PYTHONPATH=. python tests/run_teacher.py`. On the isolated checkout all 149 Python tests passed after providing the bundled audio fixtures, 14 Node suites passed, syntax and diff checks passed. Six teacher browser flows and fourteen distinct supplementary Chrome suites passed during the iteration with temporary accounts and providers disabled. Repeated the six teacher suites and seven supplementary suites on the final build. No live Google synthesis or learner writes.
- Reproduce the remaining issues with live cases 17 and 46 or transfer cases 7 and 11. Next validate corrections as full clauses, keep lexical identity across combined edits and measure detailed-mode UI replies on new unseen data.

## Public source history · v0.1.103

- The publication review covered all 79 outgoing commits and 499 file versions. Replaced a machine-specific path in the original upgrade report with a relative path before publication. All 69 affected snapshots were compared at the tree level. No application files changed. The existing release still resolves to v0.1.103.
- Earlier logs may cite pre-publication local commits. The published query fix is 718cffa and the deployment record is 9d8a104. Keep the old history local. Base new branches on the current main and cherry-pick individual reviewed fixes from older worktrees instead of merging the old history.
- Check publication with `git rev-parse main` and `git ls-remote origin refs/heads/main`. Push only the reviewed main ref without automatic tags.

## Production · v0.1.103 · English questions about French phrases

- Fast-forwarded local main from 29e5f9f to 9927396. Restarted Mobile.command and Online.command without changing the gateway or login policy. Database backups in `private/releases/before-reader-query-20261228-212155/` passed integrity checks. Post-release verification found all prior account, history, snapshot, language, recording, usage and reminder rows intact.
- Repeated 14 Node unit suites before the merge and all six isolated teacher browser suites on merged main. The first public health request timed out during restart. Retry and the public login page returned v0.1.103. `node tests/online.browser.cjs` passed mobile layout, invitation flow, anonymous isolation and POST forwarding. Authenticated tests used local disposable accounts only.

- Reproduced both mixed-language cards on v0.1.102. The parser passed trailing English instructions to the French analysis and playback tools. An early return for classroom imperatives also bypassed intent extraction.
- Main and Side Chat now resolve English lookups before treating bare classroom instructions as reading material. Pronunciation and meaning use the same French target as playback. A new follow-up can recover the target from a legacy card without rewriting stored history or recordings. Added offline reference cards for the isolated article and classroom phrase and a nasal vowel cue.
- To reproduce, ask `un pronunciation in french`, then `trouvez la question meaning in french`. Play each card. Reload and ask `再读一遍`. The second French phrase should be used again. Check a different phrase with `What does ouvrez le livre mean in French?`.
- All 14 Node unit suites passed. With PARLEO_EVAL_COURSE pointing to the authorized local course directory, `PYTHONPATH=. python tests/run_teacher.py` passed six isolated Chrome suites including the new query test at 390 and 1280 px. This test intercepts playback and checks its request body. The historical reading-list, language.test and side browser suites passed. The phrase browser suite initially timed out in a worktree without .venv/bin/slide-ocr and passed unchanged after linking the project environment, with simulated voice.
- These are bounded request patterns. Free-form multilingual questions are not fully classified. Existing incorrect cards are unchanged. Resend the question for a new card. No live cloud synthesis was requested.

## Production · v0.1.102 · Chat-first teacher

The production checkout on the Mac fast-forwarded local `main` from 09ed545 to 1cd0adc (ten commits from `upgrade/teacher-home`). Restarted Mobile.command followed by Online.command under the existing gateway and learner access policy. No new providers or schema migrations. The GitHub remote was unchanged.

- Before restarting, backed up learner, speech archive and usage databases to `private/releases/before-teacher-home-20261228-205425/`. After restart, the local verification script found all previous account, snapshot, history, language, recording, usage and reminder rows intact.
- The public login page and `GET /health` returned v0.1.102. `node tests/online.browser.cjs` passed for the mobile login layout, invitation links, anonymous isolation and POST forwarding. No real learner credentials were used. All five teacher browser suites passed again on merged main using isolated accounts on loopback.

### Delivered and verified

- b4bd1d1 added bounded follow-ups, dated retrieval, lookup and intake evidence, corrective feedback and explicitly confirmed error practice. a661c8d kept the active verb for question forms and verified the separate save receipt and intake.
- 7ddde35 made Chat the initial route. Progress keeps the old URL. New chats show at most two dismissible suggestions from active course and practice data. Existing chats retain their messages. Sidebar tools and local-only French dictation share the composer.
- 1dbbf30 addressed a reproducible all-lessons selection returning after clearing and reloading. Scope edit ancestry preserves causal updates while rejecting conflicting siblings.
- 1e130f7 and 5876cf5 added removable contextual excerpts and scoped practice from Reader, vocabulary, lessons, grammar and mistakes. b57771e added the current shadowing sentence. Speaking audio never enters that attachment.
- 75cd190 added a ten-item A1 grammar self-test with resumable responses, post-submission explanations and recorded attempts. 4a90746 connected encountered vocabulary, persistent English gloss preferences, recent vocabulary for generation and shared article identity in Reading and Listening.

### Validation record

- Baseline of 140 Python tests, 13 JavaScript unit suites and eight selected Chrome suites. Local Qwen3.5 9B with thinking off and a 12,288-token context was compared with the existing application on three topic switches. Raw generation continued discussing a previous verb on the country-gender question. The old pipeline recovered the gender but gave a circular reason. Raw observations ranged from 10.75 to 17.30 s and the old pipeline from 3.49 to 8.97 s. These are individual probes, not benchmarks or an accuracy estimate. No alternative model was evaluated.
- `python -m unittest discover -s tests -p 'test_*.py'` passed 141 tests. Node passed 14 unit scripts in tests matching *.test.cjs or *.test.mjs excluding the browser-based language test. `git diff 09ed545 --check` and Node syntax checks passed.
- The isolated local browser runner exercised 48 distinct suites across the iteration, including language.test. All 48 passed after fixes. A stale runner entry for an absent material.browser.cjs file was excluded from this count. The layout matrix passed 168 combinations. The new homepage verified 320, 375, 390, 430, 768, 1280 and 1440 CSS pixels. Coverage includes English and Chinese, reload, account separation, OCR, interruption, offline edits, sync conflicts and scope selection. The continuity test now visits Progress explicitly after verifying the new user's blank Chat.
- The final five teacher flows passed again using `PYTHONPATH=. .venv/bin/python tests/run_teacher.py`. They cover mocked voice recognition, simulations of article generation and side replies, actual DOM interactions and disposable persistence. The bounded turn sequence completes without a tutor model call. A separate Chrome login on the isolated preview confirmed v0.1.102 and the composer in English and Chinese. Screenshots are ignored local files under private/teacher-qa.
- Follow the isolated preview procedure in README. Try a verb and then a different verb, select one Reader sentence, ask for dictation in Side Chat, then take the A1 exam, reload and review a missed item after submission.

### Limits and next checks

- This is the Chat-first milestone of the [product direction](PRODUCT_VISION.md). The new deterministic grammar coverage is finite. Open-ended reliability, general semantic error detection, device microphones, real mobile background audio, paid voices and authenticated production use were not certified.
- The local recognition button requires an installed on-device French recognizer. Recommendations are suppressed per browser and profile. Side drafts stay in the current tab. A saved article has one stable record across sections. Audio still requires an explicit playback action. Lesson context can use the linked starting PDF page, not the scroll position of an external PDF viewer.
- The browser restricts hints during an A1 self-test. No official score, secure proctoring, automatic TCF mock exams, validated listening item bank or full writing and speaking assessment. Next prioritize unseen French teaching scenarios, calibrated audio items for dates and times, profile-aware follow-ups and real-device checks.

## Production · v0.1.93 · Full A1 workbook

- Fast-forwarded main from f3370eb to d54f22c. Copied and compared the private guide locally. No course data was added to Git. The Mac responded on v0.1.92 before release while public health timed out. After restarting the existing launchers the Mac and public endpoint returned v0.1.93. The public health request returned 200 in 0.78 s and tests/online.browser.cjs passed, including anonymous denial for an exercise clip. The site still requires the Mac and tunnel to remain online.
- Backed up the three existing SQLite databases in private/releases/before-workbook-20261228-193936. Integrity and post-release comparisons passed for accounts, snapshots, languages, history, recordings, reminders and usage. Replayed tests/full-workbook.browser.cjs on the main checkout with a disposable local account. The eight page cases, request mismatch and hidden answer checks passed. No production learner session was used.

- Mapped all 274 numbered exercises on 91 printed exercise pages to 290 original answer regions. Sixteen exercises need two regions. The private edition includes 274 original question crops, compact answers, Chinese study notes and vocabulary. Retained the original six detailed annotations. Corrected a lesson 21/22 collision in question 2 and tested both lessons separately.
- A single image can be sent without a caption. Explicit exercise numbers restrict the answer. A conflicting page or invisible question asks for clarification. Book-only mode also works with images. Unrecognized images in ordinary mode are marked unchecked. Original pages and images require the existing authenticated session.
- Local verification used independent Vision runs on rendered pages and on individual question crops. All 91 pages and 274 crops returned the expected exercise sets. All 564 image responses and 11 key references passed tests/local_workbook_eval.py. This measures retrieval on these scans, not the accuracy of every transcription, variant answer or phone photo.
- Disposable Chrome sessions passed workbook-screenshot, workbook-review and full-workbook with mobile and desktop widths from 320 to 1440 pixels. Full P9 now includes exercise 3, while the explicit 1–2 request excludes it. Tested key continuations, missing questions, hidden solutions, reload and unchanged progress. Local observed time from upload through recognition on eight JPEG cases was 1.89–2.90 seconds, excluding internet latency.
- Ran unittest discovery in tests with local audio fixtures (140 passed), all 13 non-browser JavaScript suites, node --check on the client scripts and git diff --check. All 16 browser regression suites passed on the final run. The scope reload test timed out once on the initial run and passed both separately and on the full rerun.
- Reproduction and private fixture requirements are in docs/architecture.md. Keep the original PDFs and guide together. Neither the course bundle nor learner data belongs in Git. Remaining work includes additional translations, skewed phone-photo tests and more detailed subitem tutoring.

## Production · v0.1.92 · Verified lesson lookup and workbook screenshots

- Fast-forwarded main from 9fb47d3 through 4a86bac (lesson evidence) to ee06648 (screenshot guides). Copied the private index and annotations to the original serving directory. Reused Mobile.command and Online.command without changing the public hostname, invitation policy or gateway configuration. No remote Git upload.
- Local backup under private/releases/before-lessons-20261228-172957. SQLite integrity checks passed. Post-release comparison found existing accounts, snapshots, languages, history, recordings, reminders and usage preserved.
- The first public health request during tunnel startup took 26.12 s. Two later requests returned HTTP 200 and v0.1.92 in 0.16 and 0.20 s. Both new tutor routes rejected anonymous POST requests with 403. The original public login and invitation smoke test passed (node tests/online.browser.cjs). No real learner sessions were used.
- Replayed both new browser tests using disposable local accounts on the released code. WebP p. 9 and PNG p. 7 matched in 2.35 s and 2.87 s locally, including OCR and upload. These are single observations, not internet latency or general Qwen performance. The 22 lesson cases comprise 17 source checks and 5 absence controls.

### Reviewed screenshot answers

- Added WebP for Chat, scoped workbook image matching, key links, reading versus key distinctions, aligned corrections and optional bilingual notes. Long matched answers open at the heading. Unreviewed image help is labelled.
- Reviewed matching currently covers workbook pp. 7 and 9, with enriched private notes for exercises 1 and 2 on each. The local notes, PDFs, screenshots and OCR are excluded from Git.
- Tests passed with python -m unittest discover -s tests -p 'test_*.py' (137), 13 non-browser Node suites and 16 existing isolated browser suites including language.test.cjs. Used a disposable account server and the private edition for lesson-evidence.browser.cjs and workbook-screenshot.browser.cjs. The latter uses PARLEO_SHOTS pointing to private renders page12.webp and page10.png, 1700 px high, plus QA_PORT. Verified thumbnail, original, history, EN/ZH and widths 320, 390 and 1280. The tested renders are not photographs taken on a phone.
- Next, add reviewed exercise pairs for more pages. Never promote a model draft to a verified answer.

### Scoped lesson evidence

- Added progress-aware Chat and Side Chat retrieval, bounded semantic ranking, exact citation checks and a guard against unsupported attribution or exclusivity. Kept workbook and glossary tools separate.
- Built a private index of 1,515 candidate spans on 157 mapped pages. Overlap from two Vision readings does not imply perfect OCR. See docs/architecture.md for reproduction.
- Passed Swift typecheck, 5 synthetic backend checks, lesson-search.test.cjs, the authenticated lesson-evidence browser replay and 15 existing simulated browser suites including language, scope, focus, workbook, writing and side chat. The original strict-mode exercise regression was fixed. Scope passed twice without instrumentation on rerun.
- Local Qwen and reference routes passed 22/22 checks in tests/local_lesson_eval.py (8 development cases, 9 other-lesson checks and 5 additional controls). The test requires the private edition.

## Production · v0.1.90 · Workbook answers and microphone practice

- Fast-forwarded main from 52b18c5 to 2d82d12. The workbook fix is 506d951, on-device speech practice is db9221f and the remaining changes provide attribution and release checks. Installed only local assets under private/phones and private/p0/layout/workbook/12.json. No GitHub push, schema migration, gateway deployment or access change.
- Three SQLite backups under private/releases/before-practice-20261228-165757 passed integrity checks. After rollout the read-only verify.py comparison confirmed preservation of accounts, snapshots, history, languages, voice archive, usage and reminders.
- Restarted the existing Mobile.command and Online.command after an initial public 503. Leave both launchers running and the Mac awake. Repeated GET /health and the public login badge returned v0.1.90. Running node tests/online.browser.cjs passed mobile login layout, invite-link forwarding, POST handling and denial of anonymous access to course, learner, voice and model assets.
- From main, ran tests/account_server.py on loopback port 18991 with a disposable database and simulated Google. QA_PORT=18991 node tests/release.browser.cjs and tests/workbook-review.browser.cjs passed. The three tests/voice-practice.browser.cjs cases in docs/audio.md passed again with simulated microphone samples and real local inference.
- No live learner login, real microphone, paid speech request or physical handset was used. Next check first model download speed through the authenticated public route and test real speakers with consent on mobile Safari and Chrome. Only verified workbook entries receive checked solutions.

## Production · v0.1.87 · Verified teaching and interactive IPA

- Main advanced from ba6a1f4 to 335ca5a by fast-forward. Runtime c1490e0 uses local Qwen3.5 9B and 26 sourced grammar cards. [Trial results and limitations](TEACHING_TRIAL.md) include both independent comparisons, the rejected versions and the subsequent regression runs.
- The original URL was offline before rollout. Started the original Mobile.command and Online.command with existing settings. No gateway deployment, GitHub push, credential change or schema migration. Keep both terminals open and the Mac awake.
- Repeated public health checks and the login page showed v0.1.87. node tests/online.browser.cjs passed public login, invite forwarding and anonymous isolation. The production checkout also passed tests/release.browser.cjs and tests/reading-list.browser.cjs using an isolated copy of tests/account_server.py on port 18987 with simulated voice.
- All three backups under private/releases/before-ipa-20261228-144516 passed integrity checks. Read-only comparison confirmed pre-release accounts, snapshots, history, languages, recordings, usage and reminders remained present.
- Next, test on a physical phone, check live pronunciation in the preferred voice and evaluate longer conversations with a fresh held-out set. No live paid voice request or learner account was used in this release check.

## Production · v0.1.76 · Chat reading lists and visible builds

Main advanced from 1ca877e to 3839da6. The existing Mobile.command and Online.command launchers restarted on the Mac with unchanged gateway and invitation settings. No cloud deployment, GitHub push or database migration. Three SQLite backups in the ignored private/releases/before-read-list-20261228-001022 directory passed integrity checks. Read-only verification confirmed preservation of snapshots, history, accounts, languages, recordings, usage and reminders.

- a19eccb displays the running build on the login page and signed-in header, returns it in /health and versions the Chat assets. The patch number counts first-parent code commits at startup, excluding Markdown and tests. Use fast-forward releases with full Git history. A focus or visibility check indicates an available update without automatically discarding drafts.
- 3839da6 recognizes multiple French quotations and numbered lines. Each sentence has a separate playback action and optional IPA and translation. The list plays in order on demand, reports count mismatches and stops on failure. Previously missed quoted lists can be rendered again from the saved prompt without rewriting history. Forvo mode retains manual links.
- python -m unittest discover -s tests -p 'test_*.py' passed 106 tests. All ten JavaScript suites passed, including 99 teaching checks. Chrome passed release, reading-list, phrase, writing, actions, chat, language and contrast. Tests covered 320, 375, 390, 430, 768, 1280 and 1440 px. To repeat, run tests/account_server.py with PYTHONPATH=. and a temporary database, then node tests/release.browser.cjs and node tests/reading-list.browser.cjs. The released checkout passed both with a disposable account on port 18982. Voice requests were simulated. No real account history or paid voice requests were needed.
- The first public health check timed out during restart. Retry and subsequent checks returned 200. Public login and health both showed v0.1.76. node tests/online.browser.cjs passed login, invitations, anonymous separation and forwarding.
- Next, check uninterrupted audio on physical iOS and Android devices. Voice fidelity and background playback were not assessed by the simulated speech tests.

## Production · Chat repetition and sentence writing

Main advanced from 64cde2c to cd92cc5 by fast-forward. Mobile.command and Online.command restarted the existing listeners on ports 8766–8768. The same public gateway, invitation policy and account permissions remain in place. No database migration, GitHub push or Worker deployment.

- SQLite backups in the ignored private/releases/before-writing-20261227-234139 folder passed integrity checks. After restart, verify.py confirmed preservation of accounts, snapshots, history, languages, recordings, usage and reminders.
- On main, the 12 focused Python tests, node tests/intents.test.cjs and node tests/gateway.test.mjs passed. Both learner prompts returned three sentences in the local API reproduction. QA_PORT=18982 SCREENS=1 node tests/writing.browser.cjs passed on a temporary account server using the released checkout. No messages were sent through a live learner account.
- The public health route returned 200 and an anonymous POST to /tutor/reply returned 401. The public Chrome run of node tests/online.browser.cjs passed mobile login, invitation, anonymous isolation and forwarding checks.

- a42d4dd trims unrelated history on named questions, retains follow-ups and requests one new example on demand. Chat and homework check for duplicate examples, repeated sentences and copied recent replies. One revision is allowed. A second duplicate returns 409 with editable input and a localized warning. Owner request summaries include a repeatedDraft boolean without storing the draft.
- 6bc4398 handles explicit Chinese sentence lists independently from the detailed lesson format. Familiar hobby phrases use local entries. Other sentences use keyed translations with up to 20 model-translated items and one retry for missing or duplicated results. Guided tasks and quoted study material stay in their original flows.
- The follow-up patch removes a fixed off-topic sample from brief answers, bounds brief output fields and retries truncated or malformed JSON within the same two-attempt limit. Earlier multi-turn trials exposed intermittent 503 responses. A provider outage can still prevent completion.
- Before the fix, a local two-turn reproduction of the reading, dance and photography exercise took 12.26 and 12.07 seconds and returned two examples each. Afterward both prompts returned all three requested sentences without model calls. These are local observations, not production latency measurements.

### Verification

- python -m unittest discover -s tests -p 'test_*.py' passed 105 tests. All nine standalone JS test suites passed, including 99 teaching checks. The language suite passed in Chrome.
- With the project root on PYTHONPATH, python tests/local_chat_repetition.py passed twice consecutively against local Qwen3.5 9B. All eight requests returned 200 in 3.37–6.16 seconds each. Both runs covered a mixed four-item list, a switch to pourquoi and parce que, then two new-example requests. Each thread had distinct examples. Different threads can reuse examples. python tests/local_tutor_eval.py passed 7/7 with two model calls and five local checks.
- Disposable Chrome runs passed writing.browser.cjs (390px, U1, two turns, reload and simulated 409), phrase, side, actions, chat, forms, language and contrast. The first side run inherited Chinese settings from another test. A fresh English session and the combined rerun with side first passed. Run the writing fixture with QA_PORT pointing at tests/account_server.py and node tests/writing.browser.cjs. No real learner or paid speech was used.
- Next steps include evaluating longer and ambiguous follow-ups, paraphrased duplicates, and semantic quality of novel translations. The checks are heuristic and scoped to recent conversation. They do not guarantee logical or grammatical accuracy.

## Production · Qwen3.5 9B and offline French tools

Main advanced from 314cf18 to aac0191 by fast-forward. The existing launchers restarted the three Mac listeners, with the same gateway and access controls. The public health route returned 200. The anonymous morphology route returned 401. The online Chrome test passed mobile login layout, invitation handling, anonymous isolation and forwarding. No real account was used for generation. SQLite backups under the ignored private/releases/before-qwen-20261227-231528 folder passed integrity checks. Post-release read-only comparisons found the original accounts, vocabulary snapshots, history, languages, recordings, usage and reminders preserved. No GitHub push or cloud model deployment.

### Release checks

- 71f813c handles named forms before stale conversation context. 6a87652 switches local Chat, Reader, cards and listening to Qwen3.5 9B, including a local-only 4B rollback. 4bd6585 integrates Grammalecte, 100 bilingual cards, grammatical hints, selected corrections, morphology in the word popup and conjugation follow-ups. No database migration.
- Synthetic model-only comparison on this Mac, one run per model via tests/local_french_eval.py. Structured output with the same 20 prompts and strict normalized exact matches. Qwen3 4B scored 16/20, Qwen3.5 9B scored 18/20. The first request took 1.833 and 15.510 seconds respectively, with different initial residency. Median of the following 19 requests was 0.591 and 1.094 seconds. Two 4B paraphrases were valid French but did not match the target constructions. Both models missed ton adresse and 9B also missed le héros. Direct tool checks for both forms passed. This is a small diagnostic set, not a general accuracy estimate.
- Run PYTHONPATH=. python tests/local_tutor_eval.py. Both builds passed 7/7 targeted checks. The candidate served five through local references and two via Ollama (4.38 and 2.31 seconds in the acceptance run). A detailed history probe initially failed with HTTP 503 after 66.89 seconds. After bounding generation and resolving known grammar cases locally, the same request returned J’habite and an elision explanation in under 0.1 seconds. Two open-ended explanations took about 11 seconds each. Generated wording can still be awkward or overgeneralized. Review before memorizing.
- Local 9B smoke checks included a French phrase translation, a generated card, detailed explanations, a six-turn dialogue and strict listening. A ten-word synthetic bank failed 95% coverage as expected and remained needs_revision. A larger synthetic bank passed unchanged thresholds in 12.4 seconds. No real speech charges or learner changes.
- Ran python -m unittest discover -s tests -p 'test_*.py' (93 passed), all ten Node test scripts including the browser language script, and Chrome tests for forms, french-tools, actions, chat, contrast, diagnostics, chat-images with LIVE=1 and phrase. Disposable loopback accounts and fixtures only. The six dictionary interactions completed in 64–177 ms on the final browser run. Mobile and desktop viewports are simulated. Speech playback used fixtures. pip check flagged existing unreadable WHEEL metadata for uvicorn and pydantic. Runtime imports, FastAPI tests and real server launches passed. Avoid reinstalling the live environment in place.
- Next, expand blind testing for free-form French usage and monitor longer listening jobs. Rebuild dependency metadata in an isolated environment before the next dependency update.

## Earlier validation · Named form questions

- The isolated branch `fix/french-form-questions` distinguishes habit, habitudes and habiter in form requests. A named form question takes precedence over the previous answer. Six common verbs use reference present forms, and habiter practice accepts the elided first person. This branch has not been deployed.
- Tested all ten JavaScript unit scripts with Node, including 99 tutor checks. Ran `node tests/forms.browser.cjs` with a disposable loopback server on 18973. Both original Chinese questions, reload, a question transformation, a switch to aller and the habiter quiz passed with model requests blocked. The actions, chat, language and contrast browser regressions passed with separate temporary data.

## Production · Chat screenshots, contrast, phrase focus and diagnostics

The Mac origin serves `ce51417` at [Chat](https://parleo-practice.parleo.workers.dev/#chat). Local main advanced from `109c8b9` by fast-forward. The Vision helper was rebuilt. Mobile.command and Online.command restarted with existing settings. No gateway deployment, Git push or password change was required.

- Before release, SQLite backups and the previous Vision binary were stored in the ignored private releases directory. Integrity checks passed. A read-only comparison confirmed preservation of existing accounts, history, snapshots, languages, recordings, usage and reminders.
- Ran `node tests/gateway.test.mjs` and the chat-images and diagnostics browser suites on the disposable server. After release, `node tests/online.browser.cjs` passed on the public origin. Public health returned 200. Anonymous screenshot, diagnostic and attachment script requests returned 401. An authenticated public browser session displayed the new attachment button alongside existing conversations.
- No exercise was submitted on the real account. Physical phone file selection remains unverified. Keep the Mac awake and both launchers running. Include the new image database in future backups after first use.

## Pre-release checks · Chat screenshots and control contrast

Testing used the isolated `fix/chat-phrase-focus` branch and disposable data.

- `e231916` applies accessible disabled states across the app. The saved vocabulary control includes a check mark. Chrome measured minima of 6.52 to 1 in light mode and 6.18 to 1 in dark mode across the 17 tested controls.
- `e90a232` adds the main Chat attachment picker, paste, drop, cancellable queued send, editable recognition, thumbnail history, original viewer, private per-account storage, retry and automatic answers. See [Chat screenshots](README.md#chat-screenshots). Images are accessible to their account even when the textbook is shared. Existing data and Reader OCR are unchanged.
- Rebuild the chat-aware Vision helper with `swiftc SlideOCR.swift -o .venv/bin/slide-ocr` in a prepared isolated checkout. Run `python -m unittest discover -s tests -p 'test_*.py'` (86 passed). All ten JavaScript test scripts passed, including 99 deterministic tutor cases. Chrome passed the actions, chat, language, contrast, phrase and chat-images workflows with temporary data on loopback ports 18972 and 18973. Use a fresh database per fixture run to avoid counting earlier archived results.
- With `PYTHONPATH=. python tests/account_server.py` and the local catalog available, run `LIVE=1 SCREENS=1 node tests/chat-images.browser.cjs` and `node tests/phrase.browser.cjs`. These exercise actual macOS Vision on a synthetic worksheet, local Qwen on a custom question, simulated Google playback, reload, independent browser contexts, upload failure, retry, removal and widths 320, 375, 390, 430, 768, 1280 and 1440. The phrase fixture supplies wrapped OCR lines. Use `node tests/contrast.browser.cjs` against the standalone loopback fixture.
- Vision can split a sentence at a blank. The Chat helper now orders fragments in the same row left to right. Qwen sometimes explained a correct verb form incorrectly. A narrowly matched present-tense exercise now uses the existing five-verb table. Generated answers may still contain mistakes, awkward punctuation or repetition. Text-free diagrams and complex page geometry remain outside the text model's input.
- Next, verify the authenticated gateway and physical phone file picker after release approval. Include both private databases in backups. Check long multi-image questions against the installed model's context limit.

## Pre-release checks · Chat phrase focus and diagnostics

The isolated `fix/chat-phrase-focus` branch started at `109c8b9`.

- `c90d97f` routes short French OCR instructions and pronunciation follow-ups through Reader. Main and side chat use reference IPA and a manual voice player. A unit glossary can no longer trigger the possessive grammar hint. Old answers remain intact.
- `c3c629e` adds a bounded owner-only event buffer, request correlation, an IPA check and an export preview. See [the developer controls](README.md#owner-diagnostics). The browser and each origin process have separate buffers. Logs cannot reconstruct past HTTP exchanges from before this change.
- Ran `python prepare_audio.py` and `python -m unittest discover -s tests -p 'test_*.py'` with 81 passes. All ten `tests/*.test.*js` scripts passed, including the language browser test. Chrome passed the actions, chat, side, reader, default_voice, voices, phrase and diagnostics browser scripts. Existing browser scripts were redirected to isolated loopback ports. The OCR binary and a synthetic start position were provided for the legacy suites.
- To repeat the new browser checks, start a fresh `PYTHONPATH=. python tests/account_server.py` with the local four-lesson U1 catalog available to the checkout. Run `LIVE=1 node tests/phrase.browser.cjs` and `node tests/diagnostics.browser.cjs`. Set `QA_PORT` for an alternate test port. The phrase fixture supplies line-wrapped OCR text. The actions suite exercises real Vision OCR. Local Qwen, Thomas and eSpeak NG ran. Google audio was simulated. The two new suites checked 320, 375, 390, 430, 768, 1280 and 1440 px. Physical phones and live cloud billing were not tested.
- Next, verify the owner panel and the invitation boundary after an approved deployment. Continue expanding ambiguous short follow-up tests, especially multi-question OCR selections.

## Previous release · AI Tutor

The previous Mac origin served `27b79e7` on [Today](https://parleo-practice.parleo.workers.dev/#today). Local main advanced from `5d7d11c` by fast-forward. No remote Git push, gateway change, database migration or password reset was needed. The [AI Tutor report](AI_TUTOR_UPGRADE_REPORT.md) covers pre-release acceptance.

- The site initially timed out. Starting `Mobile.command` then `Online.command` restored the loopback listeners and existing tunnel. Keep both running on an awake, connected Mac. If a code rollback is needed, use the previous revision in a separate checkout and preserve current learner data.
- SQLite backups of learner state, speech usage and recordings passed integrity checks under the ignored local `private/releases/` directory. Read-only comparisons confirmed that accounts, snapshots, history, languages, usage and recording metadata with audio lengths were retained.
- `node tests/gateway.test.mjs` and `node tests/teaching.test.cjs` passed. `node tests/online.browser.cjs` passed against production at 375 and 390 px, including invite handling, remembered sign-in defaults and anonymous access restrictions. The public page returned HTTP 200. A retained browser session opened Today with the existing lesson, Learning memory and the new Grammar list. No live Google synthesis or new learner answers were requested.
- Next steps include testing on physical phones, conflict recovery for divergent answers, reviewed evidence beyond the current workbook sample and human evaluation of A1 dialogue quality.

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

## Local A1 reference collection

- Added a private reference index for 188 original video tracks across units 0–9. The textbook panel follows lesson changes and supports unit extras, the full list, playback speed, looping and continuous playback. The three original PDFs have edition-specific page links. Workbook answers are available for the 36 regular lessons.
- Verified all 188 archive entries by reading them and probing H.264 and AAC streams with ffprobe. Total rounded duration was 15,484 seconds. Visually inspected student headers, workbook contents and answer headings. Only the current private edition uses this map.
- Passed .venv/bin/python -m unittest discover -s tests (43 tests), node tests/references.browser.cjs, node tests/catalog.browser.cjs and node tests/layout.browser.cjs (40 combinations). Muted Chrome checked playback of track 27, track navigation, loop state, PDF range requests and lesson updates. Full listening and every browser PDF viewer remain unverified. Next, consider per-track transcript indexing. No course files are tracked.

## Chat P0 baseline and checklist

Branch codex/chat-p0 starts at 559378d. The worktree already contains uncommitted local course media support across ten files. Preserve these edits separately. Do not push. Local study origin is http://127.0.0.1:8765. Different ports, hosts or profiles isolate browser storage. Baseline verification passed 43 Python tests, book and slide Node tests and script syntax checks. Local Ollama serves qwen3:4b. No Chat routes or canonical result store existed.

The private catalog links 40 entries to vocabulary and chapter starts. The student book, workbook and answer scans are present, without a usable student text layer. There are 188 indexed media files. Personal notes are browser-local and keyed by volume, unit and lesson. Keep OCR text, derived indexes, screenshots, prompts and learner state private.

- [x] P0-02. Index local evidence and verify scope, locators and unsupported queries.
- [x] P0-01. Build Chat and verify actions, OCR, generation, role-play and recovery.
- [x] P0-03. Link canonical results and histories, migrate existing playback and verify deletion.
- [x] Run A1–A12 and independent reviews, fix regressions and record local commits.

### P0-02 retrieval checkpoint

- Local Vision indexing covered 157 student pages and 92 workbook pages across 40 entries. No answer key or media transcript retrieval. OCR may contain errors. Run swiftc CourseOCR.swift -o .venv/bin/course-ocr and invoke the executable with the verified PDF and an empty private/p0/student or private/p0/workbook directory. The page mapping applies only to this local first edition.
- The independent reviewer reproduced volume collisions, phonetics ambiguity, Chinese page parsing and workbook fallback. Added guards and regression tests. Passed 47 Python tests and node tests/grounding.test.cjs. The in-progress Chat client passed the two-unit Chrome fixture through article history and back. Next, finish Chat actions and verify real model outputs.

### P0-01 Chat checkpoint

Retrieval commit 864eab9. Chat now supports bilingual starters, editable local OCR, lesson evidence, homework tables and follow-ups, reading, vocabulary, long drafts, written dialogues and turn-based role-play. Chat results are local to this origin.

- Reviewer found English dialogue routing, feature questions, length recognition, free conversion attribution and multi-turn role responses. Added guards and regression checks. Reran 48 Python tests and Node intents and grounding tests. The isolated Chrome action and two-unit fixtures passed, including local Vision and synthetic page checks. The original 40 layouts passed.
- Local Qwen returned a 73-word chapter article and a 74-word conversion. The conversion repeated narration, so the follow-up prompt now requests direct exchanges. An earlier 37-word response and a short free dialogue were below target. These are labelled unmet, never promoted to ready. A live role response failed validation. Retesting a constrained one-turn schema.
- tests/long_live.py generated 1,004 words in ten sections. tests/long_player.browser.cjs passed with muted Thomas. Human listening quality was not assessed. Next, verify playback persistence, manual history and deletion. The initial pause test returned idle.
- The live rerun passed tests/actions.browser.cjs with a 60-word free dialogue and a playable-format role transcript. Both browser fixture suites passed again.

### P0-03 history checkpoint

Chat commit 350d592. A shared browser-local record stores the content once. Section lists and conversation messages resolve its ID. Manual reading, listening and legacy story migration now feed the same archive.

- Independent review found early draft cleanup, missing delete confirmation, lost playback time, drifting manual lesson scope and retry overwriting an unrelated input. Added regressions and fixed all five. Confirmed tests/history.browser.cjs, tests/actions.browser.cjs, tests/listening.browser.cjs and tests/recovery.browser.cjs in isolated Chrome. Verified denied storage, failed writes, resumable sections, concurrent reads and retained results without dangling backlinks. Muted playback passed a sentence-offset check.
- Live chapter conversion now uses direct turns, but one sample missed the length target (55 words). Next, check generation quality, rerun all suites and review the complete branch.

### Cross-feature review and final regression

History commit f6136b9. The final reviewer identified an English save-prefix collision and a stale vocabulary snapshot in a second tab. Both reproduced before correction. The independent reviewer subsequently verified both corrections. Chrome verified two sequential saves in different tabs with preserved mastery. The controlled busy response and duplicate click used the same retry ID. Reopening retained conversation links without a model call.

The live sample initially repeated article sentences in a conversion. Added overlap rejection, topic cues, speaker checks and a bounded repair. A missing-page question initially triggered a 503 because the model restated an unverified locator. Keep the rejection and strip locator context before asking an independent language question. The identical live request subsequently passed. See docs/chat-review.md for commands, findings and limitations.

### Chat P0 acceptance

Implementation commits in order are 864eab9, 350d592, f6136b9 and 0678d53. No remote changes. The original ten unrelated working files remain outside the commits.

| Scenario | Verification | Observed result |
| --- | --- | --- |
| A1 | Live UI | Six groups, interrogative follow-up, recovered thread and homework table |
| A2 | Live Vision | Pasted synthetic image, edited input, corrected prompt saved |
| A3 | Simulated corpus | Duplicate lesson numbers in two units, clickable matching excerpt and unchanged progress |
| A4 | Live local book and Qwen | Missing page declined, separate general supplement returned, no invented locator |
| A5 | Live Qwen | 72-word basketball article and 70-word dialogue, distinct records and inherited scope |
| A6 | Live Qwen and fixture UI | Unscoped dialogue and one-turn role responses, explicit finish. Verified archive opening with a fixture |
| A7 | Live local reader | Lookup left membership unchanged. Explicit save preserved mastery. Section destinations checked with fixtures |
| A8 | Live local book | Reload, original message, retained result and cleaned backlink without another generation |
| A9 | Simulated faults | Busy, stop, retry, double click, quota, unavailable storage, draft recovery, concurrent translation and explicit versions |
| A10 | Live Chrome | Both languages, 390 and 1280 pixels, drawer, IME event, long synthetic tables and safe markup |
| A11 | Live muted Thomas | Legacy migration, pause, resume, settings, line and time offset. Long article playback passed again |
| A12 | Live private volume | Matched all cited records for the selected lesson against local evidence and checked vocabulary overlap and French output |

Final checks passed 52 Python unittests, syntax checks, four Node unit suites, all 17 browser scripts and the language browser check. The two-unit corpus and injected failures are synthetic. Six screenshots are stored locally outside Git. See docs/chat-review.md for reproduction and review notes. Remaining quality work includes smoother French, OCR corrections and human listening evaluation. A later free sample contained 56 words and was correctly marked below target. Repeated ideas and register changes remain possible. Next, gather explicit learner feedback on naturalness before considering another model.

### Model-backed homework repair

The initial habiter exercise bypassed the model. A general Chat request reproduced HTTP 503 after 49 seconds. Replaced the generic payload for Chat and homework with structured teaching fields and separate subject fields for conjugation practice. Verified the actual failed aller request in the original browser thread with all six forms, examples and recall prompts. The local API returned HTTP 200 for both a general question and the exercise. Passed 53 tests with .venv/bin/python -m unittest discover -s tests. Model wording can still vary. Next, expand live homework checks across tenses.

## Printed-page glossary practice

- Done: resolve student print pages across lessons, distinguish PDF page numbers, and drill a verified column from Chinese to French. The local edition uses PDF minus two based on sampled footers.
- Decision: keep reviewed rows in ignored private/p0/layout/student/<pdf>.json (printed, pdf, left and right arrays of French, usage and Chinese triples). No model fallback or mastery changes for column drills.
- Verified: .venv/bin/python -m unittest discover -s tests (53 passed), node tests/grounding.test.cjs, node tests/intents.test.cjs and node tests/columns_live.browser.cjs (Chrome, print 31 / PDF 33, left 19 and right 18, no model calls, unchanged lesson). Reproduce with "Practice textbook P31 vocabulary left column".
- Next: only print 31 has manually checked columns on this machine. Extract bounding boxes and verify additional pages before enabling their drills. Recheck offsets if replacing the edition.

## Local desktop launcher and mobile manifest

- Build with zsh desktop/build.zsh and open build/Parleo.app. This launcher points to the existing checkout, uses Chrome app mode when available and keeps the loopback server. Rebuild after moving the checkout.
- Verified plist validation, Launch Services open request, Chrome manifest and icon decoding, and no document overflow at 375 px across five routes. Cold startup and physical phones remain unverified.
- Next: decide between private device access and a hosted service. Keep the unauthenticated backend private. Phone access needs a reachable secure origin and data sync. The manifest alone does not provide offline operation or native packages.

## Personal mobile access

- Implemented opt-in word bank and lesson sync with per-word three-way merge, revision checks, initial device backup and SQLite history. Dedicated Tailscale Serve launcher and owner-only ingress are documented in docs/private-access.md.
- Passed 54 Python tests and node tests/sync.browser.cjs against the disposable server, including mobile viewport, two-way edits, conflict choice and deletion. Installed Tailscale and started the dedicated node. It requested interactive login.
- Pending owner login, HTTPS approval if needed, and physical phone verification over cellular. The local app remains on port 8765. No public listener or commercial multi-tenant deployment.

## Personal sync verification

- Chrome and the in-app browser both displayed successful sync after versioning the client scripts. The iOS peer answered a Tailscale ping. The private HTTPS Serve configuration still requires owner activation.
- Verified 54 Python tests and the disposable two-browser sync suite. No synthetic words were added to the personal database. Pending a real Safari request and cellular verification.

## Mobile TLS repair

- Preserved the private node login and configured its certificate directory. Serve reported tailnet-only access and ACME issued the expected hostname certificate. Mobile.command logs allowed page and learner request status without query strings or content.
- Passed .venv/bin/python -m unittest discover -s tests (54 tests) and node tests/sync.browser.cjs against the disposable server. A local proxy simulation read the same snapshot as desktop. Check private/mobile/ingress.log for real phone traffic separately.

## Explicit local speech recovery

- Both live voice endpoints reported Google disabled. Added one-time Thomas playback and a persistent local voice selector. No automatic fallback or provider requests.
- Passed node tests/local_voice.browser.cjs, node tests/voices.browser.cjs and node tests/repetition.browser.cjs. Real Thomas playback advanced in muted Chrome. Google synthesis was simulated. Physical iPhone playback remains unverified.

## Shared speech guard

- Added a persistent 900,000-character rolling 32-day preflight guard and local remaining allowance. Cloud configuration stays off. Restart both services when credentials are provisioned.
- Passed 56 unittest cases and the voices, local_voice and repetition browser suites. Mocked Google requests only. Google billing and real cloud synthesis remain unverified.

## Personal Chirp activation

- Dedicated billed project enabled with owner approval. The two launchers use the isolated gcloud profile. The new 500,000-character rolling 32-day limit supersedes the earlier limit. It cannot guarantee a zero invoice across shared billing.
- Passed 57 tests with .venv/bin/python -m unittest discover -s tests. Live Bonjour synthesis produced nonempty WAVs for four voices in each of fr-FR and fr-CA. Muted desktop Chrome playback advanced and the mobile backend reported the same shared allowance after the ninth request. Physical phone playback and the eventual invoice were not verified.

## Personal history sync

Completed automatic import and cross-browser reconciliation of conversations and archived learning results. The trusted desktop shares the pinned private owner identity. Deletions propagate. Drafts and local media stay on the device.
Passed .venv/bin/python -m unittest discover -s tests (58 tests), node tests/history_sync.browser.cjs and node tests/sync.browser.cjs against the disposable tests/sync_server.py. Keep synthetic writes off the live server.
Chrome and the in-app browser showed matching archive counts and successful sync. Next, refresh any remaining old browsers and verify on a physical iPhone.

## Private account sign-in

Completed password login, owner-authorized profile registration, logout and automatic learner sync. The owner keeps the original personal snapshot and pinned history keys. Browser cache keys are scoped by profile. The private SQLite backup passed integrity_check before provisioning.
Verified 58 tests with .venv/bin/python -m unittest discover -s tests. Ran node tests/accounts.browser.cjs against PYTHONPATH=. .venv/bin/python tests/account_server.py and both sync browser suites against tests/sync_server.py. All passed. Chrome and the in-app browser both showed synced lesson 3 and matching archives after cache versioning.
Next, sign in from any remaining legacy browser and a physical phone. The server word bank was empty at verification. Personal profiles share this trusted device and course assets.

## Chat follow-ups and speech archive

Completed private recording history and bounded context for chat and homework (eight prior exchanges within a character budget). Glossary IPA follow-ups reuse the previous drill, including variants and printed pronunciation hints. Earlier answers stay intact.
Verified 60 tests via .venv/bin/python -m unittest discover -s tests and node tests/intents.test.cjs. With PYTHONPATH=. .venv/bin/python tests/account_server.py, node tests/context.browser.cjs passed the local P31 left column, 19 IPA rows, right column and mobile recording panel checks. The local Qwen tutor recovered aller and nous allons after an intervening topic. Cloud synthesis was mocked for cache and isolation checks. No live cloud request. Next, verify real playback on a physical phone.

## Interactive Chat vocabulary

English is the default. Account language is loaded at sign-in and checked on focus and every 15 seconds. Chat glossary rows show reference IPA, voice selection and playback. Saved recordings are matched before asking for consent. Repeat playback reuses object URLs until stopped. No playback changes mastery.
Passed 62 tests with .venv/bin/python -m unittest discover -s tests. Ran node tests/context.browser.cjs then node tests/glossary.browser.cjs against PYTHONPATH=. .venv/bin/python tests/account_server.py. Verified P31, profile language on two browsers, mobile layout, simulated speech reuse and wrapping from item 20 to item 1. Local Qwen returned structured fruit entries. Next, check actual Google audio and iOS playback on device. No live cloud calls were made.

## Daily speech consent and usage

The header reports shared rolling usage, remaining local capacity and profile cache count. All study players check saved speech before requesting cloud permission. Confirmation applies across the profile until the Mac calendar date changes. The local limit is unchanged.
Passed 63 tests with .venv/bin/python -m unittest discover -s tests. Ran node tests/context.browser.cjs then node tests/glossary.browser.cjs against PYTHONPATH=. .venv/bin/python tests/account_server.py with simulated audio. Checked the live profile status handler and private ingress. The live browser session expired before visual verification. Next, check on a phone. No Google synthesis performed.

## Short speech quality guard

Repaired two owner recordings in place after local backup and listening checks. Both originals were 200 ms low-level noise. Verified cached retrieval against the replacement WAVs. No private recordings are tracked.
Passed 64 tests with .venv/bin/python -m unittest discover -s tests. The new mock covers retry, reservation, cache reuse and rejection after a second weak response. Next, monitor other voices for weak responses. The heuristic cannot detect mispronunciation.

## Chat reply language
- Resolve explicit language requests, then recognizable Chinese, English or French questions, then the account locale. Store the decision on each turn. Keep examples, role play and voice selection independent.
- Passed .venv/bin/python -m unittest discover -s tests (65), node tests/intents.test.cjs and isolated Chrome tests context.browser.cjs and language.browser.cjs (mock tutor for routing). Local Qwen returned the requested languages for 请用法语解释 bon, bien and bon 和 bien 有什么区别？ after Chinese history.
- Next: evaluate mixed-language requests and grammar accuracy. Qwen still occasionally mislabels bon. Dedicated dictionary translations and textbook glosses remain Chinese. Physical phone not tested.

## Hierarchical Chat scope and vocabulary import
- Per-thread unit and lesson checkboxes support mixed selections, all lessons and independent chat. Changing the selection starts a fresh model context without deleting messages. Multiple lessons supply glossary context, not full textbook text.
- Import with "Import U1 L1-L3 into my word bank" or the Import words shortcut. Preserve phrases and existing ratings. Local private/book/reviewed-terms.json overrides Chat catalog terms for U1 lessons 1–3 (94 normalized unique entries). The remaining lessons use the existing catalog and need verification. Keep this private file outside Git.
- Passed 65 Python tests (.venv/bin/python -m unittest discover -s tests), Node grounding and intents tests, and isolated Chrome context, language and scope browser tests. Reproduce with tests/account_server.py and node tests/scope.browser.cjs. No personal bank mutations or physical phone test.

## Bilingual vocabulary cards
- Shared localized meanings, IPA, French examples and playback for Chat, the bank and expandable chapter lists. 94 starter cards and local Qwen notes. Google speech requires explicit playback.
- Passed .venv/bin/python -m unittest discover -s tests (68), Node intent and grounding tests and isolated Chrome glossary, scope, language and context checks. Google playback simulated. Review generated translations when expanding the dictionary.

## Tap to look up French words
- Tap a word in Chat, Reader output, examples or listening lines to play or save it. Tap the line number to jump to a sentence.
- Passed node tests/lookup.browser.cjs and node tests/lookup_live.browser.cjs against tests/account_server.py. Verified real Qwen for maison, 94 examples, simulated Google reuse across capitalization and language switching. Mobile Chrome viewport only. External PDFs, images and editable fields are outside this interaction.

## Larger Chat workspace
- Chat uses the available viewport, with an expandable composer, a single row of shortcuts, and a full-screen toggle (Escape to exit). Other panels retain their original width.
- Passed node tests/chat_space.browser.cjs and node tests/scope.browser.cjs with the disposable account server. Measured Chrome at 1366x768, 820x900 and 375x800 with simulated messages. Desktop thread grew from 668x280 to 1102x370, or 1358x536 expanded. Physical mobile keyboards remain unverified.

## Workbook exercise lookup
- Explicit workbook print/PDF pages resolve independently of the active lesson. With textbook context enabled, ask for workbook P7 exercises 1 and 2, then request answers. Verified P7 exercises 1–4 against PDF 10 and the answer key on printed page 212. Local data lives in private/p0/layout/workbook/10.json outside Git. Other pages fall back to page OCR and the original page when the reference viewer is installed.
- Passed 68 Python tests, node tests/grounding.test.cjs and isolated Chrome workbook.browser.cjs and context.browser.cjs. Workbook test used the local private edition, L1 selection and disabled tutor inference. Next: review more exercise layouts. No physical phone test.

## Selection and side conversations

- Done: select text in Chat or supported study views to quote it in the main composer or ask in an independent conversation. Reopen saved side threads with the arrow in history. Both composers queue local requests on the same page.
- Decision: use detailed explanations for ordinary tutor questions unless brevity is requested. Use a reviewed address contrast for the recurring ton/ta error. Keep the model outside trusted textbook retrieval.
- Verified: .venv/bin/python -m unittest discover -s tests (70 passed), node tests/grounding.test.cjs and node tests/intents.test.cjs passed. Chrome side.browser.cjs (mock replies including queue cancellation), context.browser.cjs, workbook.browser.cjs and chat_space.browser.cjs passed with disposable accounts. Live local Qwen ran in Chrome with bon et bien selected and a Chinese comparison question. The small model still occasionally mixes languages or repeats a translation. Exact trailing translation duplicates are now stripped.
- Next: test physical mobile selection and cross-device continuity. Reproduce by selecting part of an answer, asking twice in Side Chat, reopening via history and adding the excerpt to a main draft. Separate tabs can still compete for the model.

## Main regression pass

- Fixed Chinese page and exercise numbers being interpreted as lesson numbers. The verified workbook link now works independently of the optional reference player. The standalone route only allows the local workbook PDF, with same-origin checks and private caching directives.
- Reproduction: run .venv/bin/python -m unittest discover -s tests, node on tests/*.test.cjs, node --check on web/*.js and tests/*.cjs, coverage_demo.py and playback_demo.py. Use the local catalog, workbook, layouts, rendered audio and long story fixtures. Run Chrome scripts individually on disposable servers. Use tests/account_server.py for 18766 and tests/sync_server.py for 18765 or substitute its temporary port for 8765 in legacy scripts. Run live inference serially.
- Passed after fixes: 70 Python tests, five JS suites including the browser language check, both demos, syntax checks and all 30 tracked browser scenarios. Verified PDF range bytes, local Qwen supplement, story generation and Thomas playback. Google synthesis was simulated. The optional local reference player passed separately and remains outside this change.
- Next: check physical phone selection, keyboard and remote connectivity. No paid cloud calls or personal data in the release.

## Public practice demo

- Live at https://breten6.github.io/Parleo/ with HTTPS. The standalone gh-pages tree (28470c7) contains only the five files from showcase/. Keep the study backend, learner data and private course material out of this branch. Changes to main do not automatically deploy.
- Three original A1 dialogues, 43 selectable terms, IPA, English glosses, browser speech, local saved words, quizzes and guided explanations. Optional device AI requires a compatible browser and explicit activation. No hosted model or Google Cloud credentials.
- Passed node --check showcase/app.js and node tests/showcase/smoke.cjs https://breten6.github.io/Parleo/ with Chrome and Playwright. Verified the public build at four viewport widths, word selection, quiz controls, persistence and looping with simulated speech events. Next: verify real device AI responses, installed French voices and physical phones.

## Cloudflare public practice

- Deployed https://parleo-practice.parleo.workers.dev/ with Workers AI and D1. Public learners can create a key-based account, recover saved words and the last lesson, delete the account, and ask contextual questions. No personal API, paid upgrade or domain purchase. The static edition links to the cloud edition.
- Decision: five AI attempts per network and 100 global attempts per UTC day. Account subscription lookup returned 403. This is an application limit, not a dollar guarantee. Check actual plan and usage before increasing traffic.
- Passed node tests/showcase/service.mjs with SQLite and mock AI. Passed node tests/showcase/cloud.cjs and node tests/showcase/smoke.cjs against the public Worker URL with two isolated Chrome sessions, temporary account deletion, a real Qwen answer, four viewport widths and simulated speech. See public-service/README.md for commands.
- Next: check physical mobile speech and keyboards, add key rotation and review usage. There is no password recovery or cloud chat history in this edition.

## Public study app
- Replaced showcase assets with a dedicated Worker app for contextual Chat, Reader, editable lessons, vocabulary status and listening. No desktop credentials or textbook files are deployed.
- Passed Wrangler dry run, node tests/showcase/service.mjs and live node public-service/check.cjs with mobile Chrome layout, Qwen, sign-in key migration, two contexts, stale-write rejection and playback controls.
- Next: improve IPA reliability, verify actual phone audio and long stories, implement image input and private library integration with explicit consent.

## Full study gateway
- Replaced the public static edition with a no-store HTTPS gateway to study.app on the owner's Mac. Existing login, personal learner snapshots, history and recording storage stay in place. No textbook or database deployment. Book endpoints require the personal profile.
- Start Mobile.command followed by Online.command. The Mac and tunnel must remain online. No unattended restart is configured.
- Passed 72 Python tests (.venv/bin/python -m unittest discover -s tests), disposable two-browser account sync (node tests/accounts.browser.cjs), and live anonymous isolation and mobile login (node tests/online.browser.cjs). Check owner login, live playback and phone connectivity separately.

## Invitation-only registration
- Added owner-issued, single-use invitations with a 24-hour lifetime. Only digests are stored. Failed name conflicts roll back redemption. Removed owner-password registration.
- Passed 73 Python tests including concurrent redemption and expiration, tests/accounts.browser.cjs with disposable accounts and tests/online.browser.cjs on the live gateway. Confirmed the invitation field on 8765. Real owner login and phone playback still need confirmation.

## Shared course access
All signed-in accounts can read course materials. The personal starting position is withheld from other learners. Invitation creation remains owner-only. Passed 73 tests with .venv/bin/python -m unittest discover -s tests and live anonymous checks with node tests/online.browser.cjs. Shared access was tested using disposable profiles and fixtures, not a real invited account.

## Invitation handoff
The owner can copy a link or code. Registration removes invisible whitespace and checks code format. Passed node tests/accounts.browser.cjs on disposable data and node tests/online.browser.cjs for live mobile prefill and anonymous isolation. No production invitation was redeemed by these checks. The original mismatched submission was not retained.

## Default synthesis
Use Google Chirp 3 HD Aoede (fr-FR) by default, respecting saved overrides. Archived words use the shared speech flow. Passed tests/default_voice.browser.cjs with tests/account_server.py (simulated speech, consent, cache and explicit choices) and eight tests via .venv/bin/python -m unittest tests.test_google_voice. No live synthesis or audio quality check.

## Study studio upgrade
Priorities: compact shell, long-form Reader, retrieval practice and Today, listening and tutor integration, reliability and regression checks. Isolated from production.

- Shell: 390px Reader primary action moved from y=798 to y=286. Tested Chrome on 390 and 1280, public anonymous gates and disposable two-browser sync.

- Reader: tested 46 sentences, no example synthesis, simulated playback, bilingual view, side and main chat, refresh and splitting. Grammar is an explicit AI request.

- Practice: passed review rules and Chrome accent correction, repeat and reload checks. No automatic mastery. Saved practice records use the existing account history.

- Verified first-N lesson selection, printed page mapping and original page links. Added Chat practice, edit actions and long-thread paging. Node grounding, book and intent checks passed. Chrome answered six aller questions and restored the thread without a model request.

- Added Reader handoff, saved range repeat, line dictation, individual reveals, meaning matching and conversation prompts. Chrome played only lines two and three with simulated WAV data. Fixed source attribution for imported text.

- Passed 168 Chrome layout combinations, 40 additional content and contrast layouts, offline edit and reopen, session isolation and concurrent history. Reused unchanged history snapshots, shortened initial sync and added reconnect handling. Verified local Qwen and Thomas in Reader with the Falco sentence.

- Local gateway simulation passed for missing configuration, network errors, upstream outages, API error separation and normal sign-in. The worker and network permissions were left unchanged in production.

- Full local Python discovery now passed all 73 tests including audio. Chrome covered OCR, blocked storage, practice, real workbook ranges, French lookup, live short listening, an existing 1,010-word recording queue and article recovery. Paged vocabulary regression checks now count every row and compare against the complete expected set. Page-only questions without evidence decline, while independent language questions can receive a labelled supplement.

- Matched explicit mastery against the current lesson on Today. Re-ran the layout matrix and practice tests and checked the 390px Google voice selection visually.

- Completed this local release cycle with 73 Python tests, 8 Node suites, 38 local Chrome scripts and one anonymous production check passing. Kept the preview isolated and used simulated Google audio. See UPGRADE_REPORT.md for reproduction and limitations. Next, verify physical mobile playback and design cross-device draft conflict handling before deployment.

- Completed automatic sign-in and temporary sessions on the upgrade branch. Kept the 30-day default and strict cookies. Added an optional 12-hour session cookie, external link recovery, and server-side revocation tests. Passed python -m unittest discover -s tests (75), node --check web/app.js and Chrome remember, accounts and recovery suites with disposable databases. Next, check session restoration on physical mobile browsers. Production remains unchanged.

## Study studio production release

- Deployed application af262e5 from local main and gateway 4223cc66-1d35-4d6e-9fa8-65a2f6e982c1 to the existing public address. The earlier local report describes pre-release validation. Preserved all ten original changes at 9a9f0cd. Previous Worker version was 056d326c-444b-496b-beec-879260f098ac. Verified private SQLite backups before switching. No migration or change to access scope.
- Used the existing launchers and original accounts, speech meter and archive. The tunnel briefly timed out during restart, then returned the updated login. Wrangler dry run, node tests/gateway.test.mjs and the online Chrome checks passed. Anonymous requests to protected resources were rejected.
- Verified the Google French voice inventory and replayed all 23 non-silent owner recordings through the Reader API on an isolated copy with synthesis disabled. No new cloud synthesis or production account sign-in was performed. Next, confirm fresh speech in a signed-in browser and test physical mobile playback.

## AI Tutor iteration log

- AI Tutor branch from 5d7d11c. Fixed five reported scope, search, mobile and chat navigation issues. Passed isolated Chrome selection, catalog, progress, layout, coaching and practice tests. Scope validation checks the outgoing lesson request separately from mastery.

- Added version-checked tutorial sessions to account history with per-skill evidence and next-day plans. No database migration. Passed node tests/coach.test.cjs and Chrome continuity, practice and coaching including a wrong answer, assisted answer, second account, new browser, completion and next-day scheduling.

- Workbook P7 exercise 2 stayed on PDF 10 across three follow-ups after an aller prompt. Chrome passed focus, workbook with the model offline, and continuity. Verified transcriptions remain limited.

- Chrome passed Reader, immersion and transfer. Local Qwen produced 43 tokens with 20 matching selected word forms and one required target in the successful U1 L3 run. Simulated audio. A single substitution scheduled the missed word. No word-level inference for shifted sentences.

- Chrome passed studytools, coaching, focus, continuity, Chat, Side Chat, accounts and blocked storage recovery after retries. Direct review found a leaked guided answer and a false age rule. Added checked grammar handling and stricter guided prompts. Final seven local endpoint checks passed with four Qwen calls.

- History accepts forward tutorial updates with a matching saved prefix during overlapping requests. Conflicting earlier answers and stale writes after deletion were rejected in temporary SQLite tests. Accounts, continuity and history sync passed in Chrome.

- Book-only requests now exclude outside tutoring and generated practice. Chrome passed focus, recovery, chat and real unavailable-page checks. Node evaluated 99 synthetic teaching decisions with zero model calls.

- Added lesson grammar heading retrieval, restricted studied-word quizzes and a Today listening action for missed words. Focus, studytools, transfer, matrix, practice, continuity, selection and recovery passed. Latest short local story matched 21 of 45 tokens in range, target 1 of 1, and retained seven distinct outside forms.

- In a Chrome fixture with 90 long messages, 20 search events fell from 220 history reads to 20. Median synchronous handler time decreased from 1.4 to 0.5 ms. Moved the engine before history hydration to prevent an initialization race. The 168-case matrix passed again.

- Checked the preview at 127.0.0.1 port 18769 with a random test password. Chrome verified Google disabled, a local workbook PDF byte range, anchored follow-ups and course grammar headings. All 78 Python tests passed. Workbook, references, focus, context, columns_live and immersion passed again.

- Final branch checks passed 78 Python tests, 10 standalone Node scripts, 44 local browser scripts and a separate browser language suite across iterative runs. The final local endpoint sample used four Qwen calls for seven checked responses. Preview stopped after validation. No production rollout. See AI_TUTOR_UPGRADE_REPORT.md for scope, failures, local reproduction and remaining work.

### Teaching checks candidate
- Extended the offline library to 26 constructions. Follow only parent links when available. Retain linear history for old imports.
- Passed `node tests/intents.test.cjs` and 10 tests from `python -m unittest discover -s tests -p test_grammar_library.py`. Pending generated-draft checks and a new paired trial.

### Frozen teaching runtime
- Added bounded example, morphology and explanation checks before returning Chat drafts. Repair once or state uncertainty. Verified single-clause edits do not need a model.
- Passed 42 tests across test_tutor, test_chat_quality, test_french_tools, test_sentence_writing and test_teaching_checks via unittest discovery. Next, run new paired integrated trials. No production change.

### Pronunciation guide preview
- Added local tips to phrase and multi-sentence replies, slow playback, saving to Today, in-card analysis reuse and cancellation. Preserved explicit playback and Forvo.
- 121 Python tests, JS syntax, ten Node test files and 42 simulated browser suites passed. Repeated reading-list, phrase, side and continuity after the cancellation and display changes. Seven local Thomas recordings passed continuous playback and slow replay in muted Chrome. No live cloud synthesis or learner data used. Paired teaching assessment pending.

### Additional development probes
- Separate development checks found missed compound ages with être and false spelling alerts for the unligated form of sœur. Verify the replacement with the dictionary before applying it. Strip Markdown wrappers while checking gender claims.
- 122 Python tests and ten Node suites passed. These fixes are outside the frozen teaching trial and receive no credit in its score.

### Repairs after masked review
- Adjusted impersonal subject, quantity pronoun and restriction matching. Added strict age comparison for simple admission notices, two-step English edits and anchored location questions. Reject unfinished examples.
- Eight teaching checks, ten grammar checks and the Node intent tests passed. Replays are development evidence only. The frozen candidate failed the deployment gate.

### Second replay repairs
- Use the falloir reference for an intervening object pronoun. Restore dropped ne only when a recognized restrictive lesson, inflection and restricted noun phrase support it. Preserve the intended bakery sense of a bread roll.
- Nine teaching tests passed. Pending integrated replay and full regression.

### Masked review and targeted repairs
- The second trial scored 36/40 usable against 15/40 with one unsupported claim. Hold 6ee8b7d. Two content warnings were genuine.
- Clarify absent pronoun context, detect alternative determiner questions, explain written negation, and anchor plural examples to the previous contraction lesson.
- The teaching checks module passed 11 tests. Keep the blind results fixed. Recheck the four failures and run the full browser suite before release.

### Language check after the combined replay
- All six replay turns cleared the automatic checks. Inspection found the French question after an example used the UI fallback. Detect a trailing French or English question while preserving explicit language requests. Intents tests passed.
- Verify the full combined suite again as regression evidence and keep the masked measurements separate.

### Release candidate v0.1.87
- See [teaching trial](TEACHING_TRIAL.md). Two independent comparisons used real local Qwen3.5 9B through temporary Chrome profiles. The second met all numerical requirements. Both warning cases were fixed and reviewed. Keep independent and replay results separate.
- c1490e0 passed 127 Python tests, syntax checks, ten Node suites, 42 shared browser suites, the separate release suite, citation persistence, 40/40 combined replay and 14/14 first-set replay. Original login timeout unchanged.
- Next, verify live health and sign-in protections with the original launchers. Test longer multi-turn reference resolution on fresh examples in future work.

### Workbook review
- Fixed the exercise-number parser when a comma precedes an instruction, filtered missing layouts and removed raw scan dumps from answers and saved display. The key can span more than one page. For missing rows cite the workbook instead of making a claim.
- Verified P9 exercises 1 and 2 against the local workbook PDF page 12 and key PDF pages 1 and 2. The local transcription stays outside Git. The source does not establish nationality despite the key supplying it.
- Node grounding and isolated Chrome workbook-review, workbook, focus and context passed. Updated the P7 test to check both links separately after its single-link assertion detected the new answer link. No learner data changed.

### Local sentence practice and workbook verification
- Added opt-in 15-second microphone practice with on-device phone recognition, uncertain positions, correction cues, replay and previous attempt comparison. No uploads, stored takes or mastery updates. See docs/audio.md for setup and reproduction.
- Ran python -m unittest discover -s tests -p 'test_*.py' (127 passed), 11 standalone Node suites and JavaScript syntax checks. Chrome passed workbook-review, workbook, focus, context, chat, reading-list, phrase and references in the isolated checkout. The standalone language browser script hardcoded to port 8765 was excluded.
- Three simulated Chrome mic runs used real local ONNX inference with synthetic correct, substituted and split French samples. Passed across widths 320, 375, 390, 430, 768, 1280 and 1440 including replay, repeated attempts, permission denial and track shutdown. These checks do not establish real speaker accuracy.
- Not deployed. Next validate with consenting learners and physical phones, check model license notices and delivery, then stage private/phones and the checked private/p0/layout/workbook/12.json alongside the app before any authorized rollout. Keep assets and learner data out of Git.

### Release preparation · sentence practice
- Added runtime and model attribution and authenticated dependency notices. Checked the pinned ONNX Runtime 1.23.2 license and the phonemizer model card. The export copies dependency notices alongside the local model.
- Isolated smoke tests with QA_PORT=18991 passed release and workbook-review. Voice-practice passed EXPECT=match, swap and weak with synthetic input. Python discovery passed 127 tests and 11 standalone Node suites passed.
- The original ingress answered locally on v0.1.87, but the public route returned HTTP 503 before rollout. Restart the original launchers and verify public isolation and the build number.
