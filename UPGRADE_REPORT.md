# Parléo study studio upgrade

## Release boundary

Local branch `upgrade/study-studio` in `private/studio`. The original working tree serves live files. Its branch, ten pending changes, running application and network access were preserved. The first local commit carries those pending changes into the upgrade for comparison. No push, deployment, production database migration, paid synthesis or upload of private materials was performed. The weekly Codex balance was unavailable. Work was bounded to one release cycle.

## Try the isolated build

The local test server is available at [Today](http://127.0.0.1:18766/#today) while the preview process is running. Use the disposable fixture from `tests/account_server.py` only. It provisions username `owner` and password `disposable-test`. The database and speech ledger are temporary. Google audio is simulated with silent WAV data. Choose Thomas for audible local playback. Do not enter personal credentials or use this instance for permanent study.

To restart the preview from the original project directory when port 18766 is free, run

~~~sh
cd private/studio
PYTHONPATH=. ../../.venv/bin/python tests/account_server.py
~~~

The test service binds to loopback. On a separate checkout, use its own virtual environment. The full private reference set is excluded from Git. The preview has a local test catalog and a fixture position at U1 L3. Full PDF, audio and OCR page indexes were connected only in targeted local tests. The public URL still runs the original build.

1. Open Reader. Insert the example without issuing a speech request. Paste several paragraphs, choose Thomas and start reading. Use the sentence numbers to jump, or tap words for help. Try a selection in either chat.
2. Switch on bilingual view, send the passage to Listen, choose lines 2 and 3, enable Loop A–B and press Play. Dictate a line, reveal it or practise matching translations.
3. Add école to Words. Try Chinese → French and enter ecole. Correct it on the second attempt. The first-attempt score stays unchanged and the word remains unmastered.
4. Ask Chat to “Quiz me on the conjugation of aller”. Complete all six turns, then open Today. Try Alt + 1 through 6 and Ctrl/Command + Enter in Reader.

## Audit and results

| Area | Starting observation | Delivered behavior |
| --- | --- | --- |
| Mobile navigation | At 390 × 844 the Reader action began at y 798.05 with a height of 43.75 CSS pixels | It starts at y 286.19 and is 46 pixels high. The top edge moved up about 512 pixels. Settings groups account, invitation, sync, quota and theme controls. |
| Reader | Long inputs exceeded the per-request limit. The example initiated work. | Paragraph-aware splitting, bounded chunks, current sentence tracking, previous/next, repeat, continuous reading, stop, OCR retry and undo. The browser test split 46 sentences and restored sentence 2. Example insertion made zero speech calls. |
| Reading support | Text, transcription and translation were coupled | Per-field toggles, individual word help, selection tools, saved sentences, optional bilingual analysis, main and side chat actions. The bounded in-memory cache keeps up to 200 analysis results. |
| Practice | Manual word states and lesson activities | Flashcards, spelling, accents, gap practice, dictation, retry queue, first-attempt feedback, date scheduling and a five-card shortcut. Explicit mastery remains independent. Today derives review and practice counts from stored records. |
| Textbook | Different editions and missing source text could yield misleading page answers | Student printed 31 maps to PDF 33 with 19 verified left and 18 right entries. Workbook printed 7 maps to PDF 10 with four indexed exercises. Exercises 1 and 2 were tested against the page even with L1 selected. Missing evidence yields a refusal to assert page contents. A separate language question can receive a labelled supplement. |
| Listening | Reading and listening were separate workflows | Save a reading as an article, review selected or missed words, repeat a range, reveal one line, launch dictation or discuss the text. Range tests observed requests for exactly two selected sentences. |
| Chat | Free-form requests could bypass practice tools | Deterministic practice plans, selected lessons and first-N lesson ranges, error-word dialogue inputs, edit and regenerate controls, safe emphasis and code rendering. Initial rendering is capped at 50 turns with earlier messages available on demand. |
| Reliability | Full history fingerprinting on idle polls, language polling every 15 seconds | Unchanged history snapshots skip rehashing. Language polling now runs every 60 seconds while visible. Sync retries on reconnect. Lists initially render 60 word rows or 40 archive entries. Blocked storage preserves the pending prompt. |

The audit identified OCR noise and incomplete layout indexes. Direct checks used the installed edition and selected verified pages. No global OCR accuracy rate or speed improvement is inferred. The deployment remains a Worker forwarding to the Mac origin. A local gateway change adds a non-cacheable bilingual retry page for unavailable root navigation. API failures remain distinct. The Mac, forwarding path and local model remain availability dependencies.

## Verification

- Python ran `python -m unittest discover -s tests` with 73 passes, no skips in the final run. The first run skipped rendered audio. Reusing the local ignored audio fixtures enabled that test.
- JavaScript syntax checks ran on every web script. Node passed book, grounding, intents, passage, review, slides, gateway and simulated showcase service tests. The additional language test uses Chrome.
- Chrome ran 38 local scripts including `language.test.cjs` and 37 local browser suites. The separate online check covered the public login and invitation UI, blocked anonymous resources and invalid login forwarding. Production learner data was not opened. Tests ran in batches with affected failures rerun after fixes.
- Both languages, both explicit themes, six sections and seven widths yielded 168 passing combinations at 320, 375, 390, 430, 768, 1280 and 1440 CSS pixels. The separate content and contrast suite covered 40 layouts. Screenshots were inspected at desktop and phone widths. No physical handset or WebKit run was performed.
- Real local paths exercised Thomas, reference IPA, OCR on a synthetic screenshot, Qwen translation of the Falco sentence, word lookup, independent supplemental explanation, short listening generation and original course playback. The private reference check enumerated 188 tracks and played selected media. The long-player test used an existing 1,010-word, 132-line article. Google tests used simulation, including consent, cache replay and explicit Canada selection. Forvo checks verified external link construction.
- Storage scenarios covered separate profiles, invitation registration, logout, simultaneous updates, stale history, draft resumption, denied storage, interrupted requests, offline editing and reopening in the same browser context. Gateway tests used local fetch substitutes.

### Reproduction

Run the commands in README, then `node tests/showcase/service.mjs`. Browser tests use Playwright and Chrome. In this workspace the Python environment is two directories above the upgrade worktree. With a fresh disposable account server, run `node tests/studio.browser.cjs`, `node tests/practice.browser.cjs`, `node tests/coaching.browser.cjs`, `node tests/immersion.browser.cjs` and `node tests/matrix.browser.cjs`. Start a new fixture process for tests that assume a clean account. Local reference suites require their ignored edition files and OCR executable.

The local run used an ignored helper `private/qa.py` to run each script on a separate loopback port with temporary storage. It redirected legacy test URLs away from the live service, injected the local tutor index and mapped the reference directory read-only for the PDF and audio checks. Do not point legacy guest scripts at the production port. The helper and machine-specific data are outside the source distribution.

| Local group | Passing scripts |
| --- | --- |
| Accounts and state | accounts, sync, history_sync, history, tabs, recovery |
| Course | book, catalog, references, workbook, context, columns_live, course_live, scope, progress |
| Reader and speech | reader, studio, voices, local_voice, default_voice, lookup, lookup_live, glossary |
| Tutoring | actions, chat, chat_space, controls, side, language, coaching |
| Listening and practice | listening, long_player, repetition, immersion, practice |
| Presentation | layout, matrix, language.test |

Local screenshots are excluded from Git. See [Reader](private/screens/en390read.png), [dark listening](private/screens/zh-CN390listen.png), [Today](private/screens/en390today.png), [desktop Reader](private/screens/en1280read.png), [retry](private/screens/retry.png), [coaching](private/screens/coach.png) and [range](private/screens/range.png). The original mobile screenshot was captured after navigation. The before/after button coordinates above use the initial bounding boxes.

## Known gaps and next steps

1. Reader draft, sentence cursor, sentence favorites, voice and display preferences remain browser-local and profile-scoped. Synced items include archived articles, practice attempts, vocabulary, course progress, language and chat history. Future work should address draft conflicts and favorites across devices without uploading unconfirmed text.
2. A closed offline browser cannot cold-start the authenticated app. Verify iOS Safari, Android Chrome, background audio, interruptions, lock-screen controls and storage eviction on physical devices. Review any proposed offline cache for account isolation first.
3. The deterministic trainer has five present-tense verbs. Other verbs use general tutoring. Spelling prompts use Chinese. Gaps need a suitable example and otherwise provide another clue. Today's practice query uses dated attempts because older word imports lack reliable acquisition timestamps. Source filters match vocabulary occurrences, not historical provenance.
4. Detailed grammar is an explicit Side Chat request. IPA and translations can be imperfect. Bilingual mode requests one translation at a time. Meaning matching uses existing sentence pairs. Unrestricted adaptive exams, discourse-level comprehension grading, full grammar indexing and a complete recheck of all course and answer pages remain open.
5. Real Google synthesis and billing, a new thousand-word generation, production account use and live failover were outside this pass. Large histories still reside in browser storage. Consider incremental persistence, monitoring origin availability and measured mobile performance before release.

## Local rollback points

| Commit | Change |
| --- | --- |
| 9a9f0cd | Snapshot of the ten existing changes |
| 0e9fa90 | Navigation, settings and themes |
| d0c07e5 | Passage Reader |
| 6df03aa | Today, retrieval practice and review scheduling |
| fe3fafd | Grounded Chat and practice tools |
| d955e9f | Listening handoff, ranges and dictation |
| becb030 | Sync, mobile contrast and layout validation |
| f9f10b3 | Gateway retry page |
| 09f07fb | Storage recovery, page uncertainty, pagination and regression tests |
| 5261184 | Current-lesson mastery and mobile voice controls |

The following documentation commit contains this report, README and status updates. Use `git log --oneline 2a549ba..HEAD` for the exact branch history. No remote changes were made.
