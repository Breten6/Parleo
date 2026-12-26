# Architecture

## Runtime boundaries

The current study UI uses plain HTML, CSS and JavaScript served by study.py on loopback. The launcher builds SlideOCR.swift for local macOS Vision recognition. FastAPI and Pydantic validate requests. Browser storage holds the word bank, lesson links, language, voice choice, the latest accepted article and an unfinished long draft. The optional textbook directory stays outside Git. Neither server has a production authentication layer. Keep both on loopback.

The developer API in api.py is independent. It uses an in-memory lesson store, an injected generator and LangGraph. Restarting clears its transient records. It does not share browser mastery data.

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
| GET /reader/voices | Indicate whether Google settings are present |
| POST /listening | Generate or continue personal practice |
| POST /listening/trim | Filter similar sentence pairs and recalculate coverage |

## Proposed persistence and conversation

A future database would separate learners, vocabulary, licensed recordings, versioned story snapshots, sessions and idempotent events. Store audio references with provenance and expiry. Isolate learners and deduplicate by event key. Planned turn and event endpoints must await user submission, support transcript correction and update learning records only after confirmed exercises. A candidate review rule schedules a missed item for the next day and extends the interval after two correct answers.

Use SQL for exact matching. SQLite is a possible offline starting point and PostgreSQL a deployment option. Consider vector retrieval only after measuring a need for course search. Expose tested functions through MCP if needed. Flutter with just_audio, Docker Compose and CI are future options.
