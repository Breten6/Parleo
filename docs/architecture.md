# Architecture

## Teacher entry and context

Chat owns the active conversation. The optional welcome is a view of existing evidence. The home module computes at most two actions after rendering, skips populated conversations and keeps a profile-scoped daily list of seen actions on this browser. It makes no generation or speech request. Progress keeps the historical #today route.

A selection produces a short excerpt and resource identity. The side panel sends the visible excerpt and source label, scopes textbook evidence by lesson and PDF page, and keeps its own message chain. Removing the context starts a clean chain. The shared preferences, deterministic teacher functions, history store and practice engine are reused. Unsaved side drafts are held in memory for up to 24 contexts in the tab. Opening a panel does not navigate the current section.

A thread carries up to 16 recent scope edit IDs. If a previous write finished remotely before a reload, an incoming edit can advance that thread only if the stored edit is an ancestor and non-scope fields match. A sibling edit does not replace it. This is a bounded retry rule, not a general conflict resolver.

The A1 self-test saves responses to a versioned tutorial. Only submission produces scored attempts. Skips remain separate from mistakes. The browser gates contextual help and restores pending sessions after reload. Answer keys exist in the local application. This design cannot provide secure exam proctoring.

## Runtime boundaries

The current study UI uses plain HTML, CSS and JavaScript served by study.py on loopback. The launcher builds SlideOCR.swift for local macOS Vision recognition. FastAPI and Pydantic validate requests. Browser storage holds the word bank, lesson links, language, voice choice, the latest accepted article and an unfinished long draft. The optional textbook directory stays outside Git. The authenticated study entry point is study.app. The unwrapped study.core is for isolated tests. Keep both on loopback and never expose the test server.

The developer API in api.py is independent. It uses an in-memory lesson store, an injected generator and LangGraph. Restarting clears its transient records. It does not share browser mastery data.

## AI Tutor execution

The Chat client resolves a request inside the active thread. Explicit page numbers take precedence over an earlier lesson. A verified workbook result stores the print and PDF page, requested exercises, selected subitem and follow-up depth. The next eligible question re-fetches the matching evidence. The third follow-up can link an original exercise outside book-only mode. Missing transcriptions retain the original-page action. Recognized grammar headings are extracted from local student pages and are deliberately incomplete.

Study commands select local actions using the active thread ID. The main conversation and side discussion have separate histories. A quoted text reference can carry through a follow-up without becoming a tool request. The model receives bounded history and validated level, language and style settings. Selected common mistakes have checked answers. Generated explanations never update grades. A conversation can still be ambiguous and a valid response shape cannot prove correctness.

The browser calls tutorEngine.step with a versioned event. A correct answer, error, hint, reveal or skip changes a session with a fixed item list plus optional extra practice. Each attempt carries a stable session and item index. Next advances after feedback. Only graded, independent first attempts contribute independent skill evidence. The daily scheduler derives due items from account history in local calendar days. Multiple error days justify a recurring-error label. A single dictation substitution can identify a word. Ambiguous changes remain sentence-level evidence.

The existing SQLite history table stores preference and tutorial records in the learner namespace. No new tables or migration are needed. The history endpoint can accept a newer in-flight tutorial snapshot that preserves saved items and attempts. Deletions win. A conflicting answer is not combined with the saved one. A concurrent edit can still lose an unsynced alternative. Keep the original device online until sync completes before switching devices. Legacy review records and manual vocabulary statuses remain separate.

## Story flow

1. Resolve explicit lesson IDs, take an immutable snapshot of known forms and reject unsatisfiable constraints. Ask for clarification if a lesson cannot be identified.
2. Draft French sentences with the selected generator. Keep the request, known forms, attempts, sentences, metrics, violations, history and status in the graph state. Do not add new words to the snapshot.
3. Validate length, required forms, coverage and the count of distinct unfamiliar forms. Feed concrete failures back into drafting. Three total unsuccessful attempts produce needs_revision. Preserve the requested limits. Only a ready developer story receives a playlist ID.
4. The study UI uses local Ollama for French and Chinese sentence pairs. Extended generation submits earlier pairs to /listening, uses opening and recent sentences as context, filters invalid or repetitive pairs and checkpoints progress in the browser. A complete article receives a whole-text check. A user can separately audition a draft.
5. Resolve human words through a pronunciation adapter. Request synthetic sentence speech on demand. Avoid duplicate external requests on resume. See [audio](audio.md).

## Measurement

Normalize Unicode, case and apostrophes. Keep accents distinct, including jeune and jeûne. Count every occurrence in the denominator. Divide known occurrences by total tokens and compare the unrounded value. Report unfamiliar forms once per distinct spelling and measure required-form hits separately. At exactly 60 words, five required unfamiliar forms cannot meet 95% coverage. Reject that plan before generation.

Matching uses declared surface forms. Elision, contractions, hyphenation, ambiguous parts of speech and conjugations require further work. Grammar, coherence, grade level and translation accuracy remain unverified.

## Interfaces

| Route | Responsibility |
| --- | --- |
| POST /v1/vocabulary/import | Import a lesson and report added and duplicate forms |
| GET /v1/pronunciations | Return recording evidence, authorization and lookup status |
| POST /v1/stories | Validate sentences against a lesson snapshot and report attempts |
| POST /v1/playlists | Produce a simulated timeline for a retained story |
| GET /textbook/one | Read the optional local catalog and initial position |
| POST /slides/ocr | Recognize an image locally |
| POST /reader/{action} | Handle IPA, speech or translation independently |
| GET /reader/voices | Report Google configuration, local usage and remaining capacity, profile recording count and daily consent |
| POST /listening | Generate or continue personal practice |
| POST /listening/trim | Filter similar sentence pairs and recalculate coverage |

## Proposed persistence and conversation

A future database would separate learners, vocabulary, licensed recordings, versioned story snapshots, sessions and idempotent events. Store audio references with provenance and expiry. Isolate learners and deduplicate by event key. Planned turn and event endpoints must await user submission, support transcript correction and update learning records only after confirmed exercises. A candidate review rule schedules a missed item for the next day and extends the interval after two correct answers.

Use SQL for exact matching. SQLite is a possible offline starting point and PostgreSQL a deployment option. Consider vector retrieval only after measuring a need for course search. Expose tested functions through MCP if needed. Flutter with just_audio, Docker Compose and CI are future options.

## Chat and section history

The browser selects a closed set of intents before calling a local adapter. Chat uses the existing reader, listening and slide routes. The tutor router provides the volume-one directory, private OCR evidence and local Qwen replies. Evidence is quoted locally. The browser constructs source buttons from retrieved records. No model output becomes a command, a link or a mastery change.

One origin-local learning record stores threads, messages, resumable drafts, results keyed by operation ID and the latest manual listening ID. A retry reuses the operation ID and replaces the run token. Only the active run can publish. Section lists search and filter the same records. Conversation deletion unlinks retained results. Result deletion removes the message reference. Manual listening archives before discarding a long draft. Legacy stories migrate after the archive write succeeds. Local storage has finite quota. Clearing site data removes these records.

### Lesson evidence

Chat sends only the current scope, prompt and a short focus to the local evidence route. Explicit selections bound retrieval. Without a manual selection, the current lesson and prior lessons form the default search space. A named lesson can be consulted without moving progress. A branch change, free topic or empty selection must not leak the previous scope.

For the verified local edition, keep the first Vision pass under private/p0/student. Generate the second pass from the same PDF into an empty, separate private directory. Rebuild both passes on edition changes. Never share the index or OCR.

    swift CourseOCR.swift private/references/student.pdf private/collation --review
    PYTHONPATH=. .venv/bin/python tools/index_lesson_evidence.py
    PYTHONPATH=. .venv/bin/python tests/local_lesson_eval.py

The builder retains contiguous normalized spans present in both readings. The API validates the PDF digest, page digest and span membership before use. The selector can return an integer only. A matching line is evidence of wording, not proof that a semantic match is correct. OCR passes use the same engine and may agree on mistakes. Rewrites are labelled and book-only mode returns the original. Explicit unsupported requests get a verification limit and a page link where possible. No inference of mastery is involved.

### Screenshot answers

One screenshot with no caption or a simple solve request is eligible for reviewed matching. Vision decodes the original under the existing image limits. The edition matcher ranks all pages before applying lesson restrictions. It compares accent-folded six-letter fragments and whole words, then checks evidence distinctive to each visible exercise. A close result requires a unique long contiguous instruction. A selected lesson cannot turn a runner-up into an answer. Neither a file name nor a page number authorizes an answer. Strong ambiguous candidates are discarded. When there is a match, the client reuses the ordinary exercise renderer, key links, history and follow-up task. The matched exercise numbers are visible. A likely page without reviewed answers can supply a navigation link only. Other screenshots still use the local tutor and carry a notice that the answer key was not checked.

Optional annotations live outside source control in private/workbook-notes.json. Each PDF-page and exercise key contains a signature of the exact reviewed question and answer plus a study object with translations, vocabulary, form labels and reading/key distinctions. Changed sources invalidate those notes. Accent corrections require aligned, accent-insensitive token sequences. A table cannot be reconstructed from an arbitrary rewrite. The legacy layouts remain available on installations without the full index. Matching cannot verify handwriting or diagram content.

### Private workbook edition

The full A1 data lives under `private/workbook-guide/` outside source control. Preserve this directory with the matching local PDFs. Its index contains SHA-256 digests of both PDFs, per-image digests, display data grouped by printed page and exercise, and a separate recognition corpus generated from high-resolution Vision coordinates. Print pages 3–93 map to workbook PDF pages 6–96. Key pages 212–222 map to PDF pages 1–11. Manual column boundaries associate one or two source pieces with each exercise. The last PDF cover is excluded.

The local preparation workflow maps category headings, checks lesson counts against independently marked key columns, renders question and answer regions, and compares answer-region OCR with edited answer notes. The guide contains study answers, including abbreviated grids and writing examples, alongside scans for verification. It does not generate translations for missing annotations. A changed PDF invalidates the edition. The authenticated clip endpoint accepts allowlisted filenames only, checks file integrity and disables caching. Original key images load on demand. Only the display data for matched questions is returned by the capture endpoint. Recognition features and image bytes stay out of the reply record.

Run `PYTHONPATH=. .venv/bin/python tests/local_workbook_eval.py` in the private QA workspace with the independent full-page and question-crop Vision results in `private/fresh` and `private/crops`. The test checks all 36 exercise counts, lesson filters, page identities, key references and original image responses. The browser test `tests/full-workbook.browser.cjs` uses a disposable account server, QA_PORT and PARLEO_SHOTS pointing to local JPEG renders named by two-digit PDF page. Never check in these materials.
