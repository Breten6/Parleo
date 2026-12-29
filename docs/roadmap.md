# Milestones

The current release sequence follows [the product direction](../PRODUCT_VISION.md). Prioritize independent French evaluations, precise cross-section context, editable learner memory and retention checks. Next, validate original listening and reading assessment items, including time and date distractors, before developing extended TCF-style simulations.

The original fourteen-day plan is a sequence of goals. See [status](../STATUS.md) for actual delivery.

| Stage | Goal | Acceptance check |
| --- | --- | --- |
| 1 | FastAPI, validation and vocabulary import | Inspect the known forms |
| 2 | LangGraph routing and retries | Reproduce successful repair and exhausted retries |
| 3 | Qwen adapter | Simulate responses offline and diagnose errors |
| 4 | Recording lookup | Trace evidence and handle missing words safely |
| 5 | Sentence synthesis and queue | Play a story line by line |
| 6 | Mobile learning interface | Read, select words and listen on a phone |
| 7 | Playback resilience | Verify gaps, pauses, speed and screen locking |
| 8 | Persistent learning records | Restore confirmed errors across restarts |
| 9 | Text dialogue | Complete three French turns about a story |
| 10 | Push-to-talk | Wait for submission and allow transcript edits |
| 11 | Comprehension and review | Use missed questions in subsequent exercises |
| 12 | Recovery | Surface timeouts, missing audio and retry choices |
| 13 | Evaluation and CI | Publish reproducible measurements with sample counts |
| 14 | Documentation and demo | Reproduce offline practice from a clean checkout |

Prioritize the path from vocabulary through validated stories, listening, dialogue and review. The current interface runs in a browser. Defer native Flutter integration, complex retrieval and extra infrastructure until the core workflow warrants them.

For a demonstration, show one repaired draft, recording provenance, listening without text and an evidence-based review suggestion. Label prototypes and simulations. Report only measured rates and latencies. Share only redistributable fixtures with explicit approval.
