# Parléo

Parléo is a local French teacher for macOS with a browser interface. It connects a textbook position, a personal word bank and short or extended listening practice. The interface supports English and Simplified Chinese. French content and Chinese translations remain in their original languages.

## Checked corrections

Ask Chat to **Correct and explain: Nous lit une lettre.** Then ask **Why did the verb change?** The teacher can check the original clause and show how the subject determines the present form. Try **Is “ma grande amie” correct?** to check the word immediately after a possessive.

The local checker covers supported present-tense agreement, counted nouns, articles, possessives, elision and age. An explanation can be rejected even if the correction is right. Compound questions and ambiguous sentences may still require Qwen3.5 9B. A topic classifier can flag an unrelated rationale, but is never treated as a dictionary or a source of grammatical facts. See the [paired evaluation](evaluation/reasons/RESULTS.md).

## Guided lessons and self-assessment

Try **Plan a 25 minute lesson** in Chat. The available stages draw on unresolved misses, scheduled recall, course material and listening. Minutes are suggested allocations. Use **Pause** to save a session. Reopen its Chat action to continue. A preview of the next lesson leaves the saved position unchanged.

In **Textbook**, open **Lesson map**. Browse indexed passages, vocabulary, grammar matches, original media and workbook references. Check wording on the original linked pages. The map joins local resources on demand. Dictionary forms, supplementary examples and generated prompts are labeled separately from index excerpts. Some words have no local definition or attested line. Use **Look up & save** for additional word tools.

Try **Test me on U1 L1-L4, 20 questions**, **A1 mock test**, or **Test me on repeated mistakes from the last week**. The last request requires unresolved independent errors on at least two local dates within seven days. An unfinished exam resumes on reload. Submission unlocks breakdowns and follow-up questions. Correction practice is unscored. Unresolved independent exam errors become eligible for a retest on a later day. Listening never marks vocabulary mastered.

Select **Listen for details** in Reader or attach a French passage to a listening comprehension request. The teacher uses explicit details and gap prompts. **TCF Canada speaking part 1** launches a self-directed rehearsal with optional notes, no recording or official grade. Speech starts only on demand. See the [paired evaluation and limitations](evaluation/course/RESULTS.md).

## Personal study plan

Open a new Chat or ask “What should I review today?” to see up to six items with reasons. The plan balances recurring mistakes, recent errors, delayed recall, flagged words, repeated Chat vocabulary, the current lesson and other saved words. Ask “What are my weaknesses?” for unresolved independent misses across sessions. Select **Review current plan** to refresh a saved recommendation, then **Start practice**. Use **Pause** and reopen the same activity to resume. Progress offers longer sessions.

The scheduler uses account records and local calendar days. Independent correct responses on separate days advance the interval through 1, 3, 7, 14, 30 and 60 days. An independent miss returns the item to review. A retry or hint alone cannot clear a miss. Looking up a word does not change its mastery. The scheduler skips unfinished sessions and mastered words. Open **Learning memory** to exclude repeated Chat terms from future plans. Only retained structured word and exposure records from the past 30 days qualify, with at least two messages per term. Removing a record changes future plans. Existing replies and started sessions are historical snapshots.

Use “New topic” to break the current thread context. For a single verified French verb, try “Conjugate prendre with tu in the future”, then “And nous?” and “Now in the imperfect.” The resolver handles present, imperfect and simple future edits. Other requests can still use the local model. See the [paired evaluation](evaluation/memory/RESULTS.md).

## AI Tutor

Open [Chat](https://parleo-practice.parleo.workers.dev/#chat) with an existing account. New accounts require a single-use invitation. See [release status](STATUS.md) for deployment checks.

### Context and verified teaching

Try “conjugate partir in the imperfect” followed by “And elles?” or “What was my last exam score?” after submitting a grammar test. The teacher uses the nearest compatible turn for inflections and saved attempts for scores. Unsubmitted answers do not count. Use “Open original” to review the source. Multilingual lookup and tool commands are resolved before generation. A missing page, score or recording can lead to a request for evidence.

The [teacher scorecard](evaluation/RESULTS.md) compares component decisions, endpoint accuracy, hallucinations and latency separately. Run `python -m evaluation.report` to audit the archived synthetic runs. See the [measurement protocol](evaluation/PROTOCOL.md) for limitations and reproduction steps.

### Teaching and pronunciation

This checkout includes [offline grammar references](docs/grammar-library.md), programmatic draft checks and [interactive pronunciation](docs/audio.md). See [the teaching trial](TEACHING_TRIAL.md) for release status and limitations. The first public release with these features is v0.1.87.

In Chat, ask for the difference between *savoir* and *connaître*, then request another example. For pronunciation, try “Read these sentences « Nous sommes avec eux. » « Ils vont chez elle. »”. Tap the underlined IPA to open a pronunciation tip. Slow playback and saving a sentence are explicit actions. For unlisted phrases use the row’s IPA action or analyze the list in order. The save action uses the current browser’s Today list.

### Workbook review and on-device speech practice

Use **Record & review** in an IPA guide or open the practice button on a sentence list. Load the scorer, then start recording. Compare a take with the original, replay the highlighted region and try the same line again. This requires the optional [local speech assets](docs/audio.md#on-device-pronunciation-practice) and a browser with microphone permission. Feedback is provisional. It never changes mastery.

For workbook requests, specify the printed page and exercise numbers. Try “Complete workbook P9 exercises 1 and 2 and check against the answers”. The app separates checked solutions from source questions and links to each available answer page. Without a checked entry it offers the original page. Verified transcripts and PDFs are private local assets.

### Isolated developer preview

Use an isolated checkout and a private browser window. The optional course argument points to the local directory containing the book catalog, page layouts and references. Omit it in a standalone checkout without licensed material.

~~~sh
PYTHONPATH=. .venv/bin/python tests/tutor_preview.py --course-root ./private
~~~

Choose a temporary password in the terminal. Sign in as `preview` at [Chat](http://127.0.0.1:18769/). Use Thomas for speech. The server uses a different cookie, disables Google credentials and removes the temporary database at shutdown. Close the private window to discard browser storage. Never point the preview at a production learner database.

Open **Learning memory** to adjust explanations or inspect evidence. **Grammar** includes searchable examples, IPA and masked verb forms. Ask Chat “Quiz me on the conjugation of aller”, select Start practice, answer once, pause, then ask “Resume my quiz” in that conversation. Open Lessons to select new words before listening. Use Reader's **Study passage** menu for focused work. See [AI Tutor report](AI_TUTOR_UPGRADE_REPORT.md) for the actual evaluation, limitations and rollout checks.

## Chat screenshots

In the main Chat composer, use the image button, paste an image or drop up to four PNG or JPEG files. Each file can be up to 12 MiB and 32 megapixels. Selecting an image sends it to the signed-in Mac server for background recognition. Open its preview to check or correct the recognized text. Ask a question or press **Send** with only the image to get an explanation. You can send during recognition and cancel the queued send. Retry a failed upload from the draft. Retry a failed answer from the conversation.

Click a sent thumbnail to open the original and use **Actual size** to inspect small print. Only the current account can retrieve its stored screenshots. The app stores original files including any embedded metadata and small previews in `private/chat_images.sqlite3`. Include it with `private/learner.sqlite3` in private backups. History includes the recognized text and image IDs. Draft uploads expire after 24 hours and expired files are purged on the next upload. Complete history sync within that window to keep sent originals. Removing the last synced message reference releases the image. Original files have a combined limit of 512 MiB per account.

The Mac uses Vision for text recognition and local Qwen for open questions. Diagrams, complex layouts and handwriting may require a clearer crop or a written description. Reading cards and clear present-tense fill-ins can use built-in reference tools. Check generated explanations before studying them. Reader retains its existing text import workflow.

## Chat pronunciation

Paste a short French phrase or select it for Chat. Ask “How do I pronounce it?” or “Give me the IPA”. A reading card uses the learner's text, local reference IPA and a translation. Select Play to request speech with the current voice. Saved Google clips are reused. Forvo mode links to human recordings. If the target is ambiguous, select the exact sentence. A translation outage still leaves the player available. Re-ask in an older conversation to get a new card without replacing an existing answer.

## Owner diagnostics

Sign in as the original owner. Open Settings and tap its heading five times within 3.5 seconds, or press Alt + Shift + D. Choose a recent main Chat turn and use **Check IPA** to test a fixed French sample locally. **Refresh** reloads events and clears the optional text checkbox. Compare matching browser and server request IDs to distinguish network errors from origin responses.

The report shows the routing decision, scope, language, elapsed time, status, cache signals and playback events when available. The server keeps up to 150 owner request summaries per process in memory. The current tab keeps up to 100. Reports show the last 30 minutes. Restarting the server or reloading the tab clears the corresponding buffer. The report excludes passwords, cookies, bodies, recordings and raw chat by default. Voluntary notes and the optional question and answer may contain personal information even after automatic filtering. Read the preview before using **Copy report**. Nothing is sent to a support service.

## Study studio

Open the app without a fragment to enter Chat. Existing conversations resume without an extra greeting. On a blank chat, dismiss a suggestion with × or start typing. Open **Study tools** in the sidebar for grammar, speaking, pronunciation, practice, exams and settings. The microphone requires on-device French recognition and inserts editable text. Use keyboard dictation if unavailable.

From another section, press **Ask teacher** or Ctrl+Shift+K. Select text first for a narrower question. Remove the context with × to start without quoted material. Use **Progress** (the existing #today link) for the study plan. It shows the current lesson, due cards, recent mistakes, a Reader draft and first attempts from the last seven days. Press Alt with 1 through 6 to change sections. Use Settings for account controls, invitations, sync, usage and system, light or dark appearance.

Start a review in Words or Lessons. Choose a flashcard, spelling, dictation or gap exercise. First attempts determine the session score. Incorrect answers return for another attempt. Successful practice schedules the next review at intervals of 1, 3, 7, 14, 30 and 60 days. Vocabulary status remains a separate learner decision. Ask Chat to “Quiz me on the conjugation of aller” to practise all six forms.

[Upgrade report](UPGRADE_REPORT.md) includes isolated preview instructions and outstanding work.

## Run the study app

Use Python 3.13 and macOS with Swift command-line tools. Install the Thomas French system voice for local speech. For translation and story writing, run Ollama locally with the qwen3.5:9b model available at 127.0.0.1:11434. No cloud account is required for the local path.

~~~sh
python3.13 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
ollama pull qwen3.5:9b
# First installation only, skip if the owner already exists
.venv/bin/python accounts.py
./Parleo.command
~~~

### French reference tools

The Mac uses [Qwen3.5 9B](https://ollama.com/library/qwen3.5:9b) for open-ended work and [Grammalecte 2.3.0](https://www.grammalecte.net/) for offline French morphology, verb tables and selected grammar checks. The GPLv3 Python package is installed separately from a pinned archive. Do not bundle third-party resources into a distributable build without a license review. The optional Singapore demo adapter is separate from the study app.

In Chat try *conjugate écrire*, *what about nous?*, *gender of maison* or *correct Je habite à Paris*. Tap a French word for its candidate lemmas. Grammalecte supplies grammatical information, not bilingual definitions. The app uses 100 local cards and asks the model for additional definitions. Ambiguous words may have several readings. Check generated explanations before memorizing them. OCR still runs in Vision on the Mac.

The local profile caps context at 12,288 tokens. To roll back the model, set PARLEO_MODEL=qwen3:4b in the backend launch environment and restart the service. There is no automatic cloud fallback. Run the synthetic probes from the project root with PYTHONPATH=. and the virtual environment active.

~~~sh
python tests/local_french_eval.py qwen3:4b
python tests/local_french_eval.py qwen3.5:9b
python tests/local_tutor_eval.py
~~~

### Start the local app

The launcher builds the Vision OCR helper as needed and opens [the study app](http://127.0.0.1:8765/). Keep the terminal open. To run the server manually after setup, use the following command.

~~~sh
.venv/bin/python -m uvicorn study:app --host 127.0.0.1 --port 8765
~~~

- [Reader](http://127.0.0.1:8765/#read) accepts typed text and pasted or selected PNG/JPEG images. Edit OCR text or undo the last scan. Paste a passage and use the numbered sentence controls or Ctrl/Command + Enter. Each request stays within 500 characters. Try example only inserts text. Use Bilingual view for a line-by-line translation, then Listen to passage to save a listening queue without autoplay. Forvo opens externally on request. Google Chirp 3 HD Aoede (fr-FR) is the default for in-app speech. Select Thomas for local synthesis or Forvo for human recordings. IPA and translation can succeed independently.
- [Textbook](http://127.0.0.1:8765/#textbook) supports manual volume, unit and lesson entry without private files. Import slides or paste notes, review extracted forms and associate them with a lesson. Fill-in exercises use the original spelling and accents. The app cannot infer classroom progress.
- [Vocabulary](http://127.0.0.1:8765/#library) supports studied, mastered and review states. Course scope includes unmarked forms through the current lesson. Select up to 12 required forms for a story. Multiword entries split into forms. Only explicitly mastered forms count toward mastery coverage.
- [Listening](http://127.0.0.1:8765/#listen) combines a topic, target words, a mastery snapshot and optional cumulative course vocabulary. Choose 20–45, 60–100 or 1,000–1,200 words. Free practice is the default. Strict practice requires at least 95% known tokens and at most three distinct unfamiliar forms. Review unmet targets before optionally listening to a draft.

Long stories take several minutes. Keep the page open or pause after a section. Resume with the original vocabulary and course snapshot. The player loads speech on demand and supports line selection, speed, repeats, gaps, looping, hidden text and translations. Select From and To, enable Loop A–B, then press Play. Dictate the current sentence or match sentences with available translations. Trimming similar lines is reversible. Check generated French and translations before studying them.

## Private data and recovery

The repository contains source and synthetic demonstration fixtures. It excludes books, screenshots, local progress, generated audio, model weights, database files and credentials. Sign in on each device to sync the word bank, lesson and history through private/learner.sqlite3. See [private access](docs/private-access.md). Offline browser storage is specific to the browser profile and origin. Cloning the repository does not restore those records. Keep private backups separately. Restore trusted files locally only.

The optional private/book/catalog.json contains an array named units and an array named lessons. Each lesson supplies string unit and number fields, a title, a numeric page and a terms array. The first volume uses printed pages 3–4 for the directory and pages 213–224 for vocabulary. The legacy catalog used an eight-page offset. For the indexed reference edition the printed student page is the PDF page minus two, and the printed workbook page is the PDF page minus three. Unit zero is a separate phonetics track. The optional private/book/progress.json supplies unit, number and a revision identifier used for the initial owner position. Advancing updates course scope without changing mastery.

## Offline developer demo

The independent agent API runs on port 8000. Its mock supports the basket topic. See [the API explorer](http://127.0.0.1:8000/docs).

~~~sh
.venv/bin/python coverage_demo.py
.venv/bin/python playback_demo.py
PARLEO_PROVIDER=mock .venv/bin/python -m uvicorn api:app --host 127.0.0.1 --port 8000
~~~

In another terminal, inspect history for the retry and ready states. Set max_new_lemmas to zero to reproduce exhausted retries.

~~~sh
curl -sS http://127.0.0.1:8000/v1/stories -H 'Content-Type: application/json' -d '{"lesson_ids":["demo"],"topic":"basket","target_lemmas":["jeudi","matin"],"word_count":[20,30],"min_coverage":0.95,"max_new_lemmas":1}'
~~~

The optional Qwen adapter uses the Singapore workspace endpoint. Review [structured output](https://www.alibabacloud.com/help/en/model-studio/qwen-structured-output) and [provider terms](https://www.alibabacloud.com/help/en/legal/latest/alibaba-cloud-international-website-product-terms-of-service-v-3-8-0) and obtain approval for charges and transmission first. Set PARLEO_PROVIDER=qwen, QWEN_WORKSPACE_ID and DASHSCOPE_API_KEY only in the backend environment. Missing configuration stops startup. Tests use intercepted responses.

## Verification and further reading

~~~sh
.venv/bin/python -m unittest discover -s tests -v
node tests/book.test.cjs
node tests/slides.test.cjs
node tests/grounding.test.cjs
node tests/intents.test.cjs
node tests/passage.test.cjs
node tests/review.test.cjs
node tests/gateway.test.mjs
~~~

See [evaluation](docs/evaluation.md) for integration prerequisites, [architecture](docs/architecture.md) for API boundaries, [audio](docs/audio.md) for voice configuration, [product](docs/product.md) for learning goals, [roadmap](docs/roadmap.md) for future work and [status](STATUS.md) for verified results.

## Local course references

With the private volume catalog installed, the Textbook panel can also use private/references/index.json, numbered MP4 files, student.pdf, workbook.pdf and answers.pdf. Each array entry has a numeric id, unit, lesson, duration in seconds under seconds, and a display title. A zero lesson denotes unit extras. The imported edition uses its own PDF start pages. Page links depend on PDF viewer support for page fragments. The earlier eight-page offset applies only to the original catalog edition. Keep these files on the local device. Run node tests/references.browser.cjs with the matching private edition installed.

### Asking about a lesson or screenshot

Select a course range in Chat, or start a fresh thread to use learning progress. Ask for a phrase, select text for a follow-up or name a lesson. Open a source link to inspect the original. Choosing no textbook disables automatic lookup. A missing passage is not proof that no alternative wording exists.

For a worksheet, attach one PNG, JPEG or WebP image (up to 12 MB) and press Send. Leave the question empty for automatic help. The original stays behind the message thumbnail. The local A1 edition covers all 36 lessons, printed pages 3–93. The matching service identifies the visible exercises, including a cropped question. To narrow a full page, type “Exercise 2” or “第 2 题”. Start a fresh conversation with no manual lesson restriction if you are working ahead. Turn on **Book only** to skip model help when a photo cannot be verified.

Open **Questions and source text** to view the original exercises. Open an original key image to compare a solution, including any continuation on the next page. The study version includes a compact answer, a Chinese learning note and vocabulary. Matching lists and grids can be abbreviated. Sample writing is marked separately. Full translations and aligned correction tables are available only where explicitly annotated. Other images receive local model help marked as unchecked. See docs/architecture.md for local-only indexing and limitations.
