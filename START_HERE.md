# Developer handoff

Read AGENTS.md and its required documents. Run the offline tests and the basket example in README.md. The original first milestone covered FastAPI, LangGraph, injected generation, vocabulary checks, successful repair, exhausted retries and API tests. Those paths are implemented. Use STATUS.md to choose the next task.

Trace one request in story.py. State carries the frozen vocabulary and current draft. A node generates or validates sentences. A conditional edge routes a failed validation back to drafting until the retry limit. Inspect the history and compare a run with zero allowed new forms. Keep paid providers opt-in and update the test record after changes.
