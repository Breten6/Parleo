# Teacher memory and continuity

The acceptance protocol and cases were committed before implementation in a211c87 and 91916d5. The original production checkout was 77aa009. The new server was frozen at d24dc96. The final browser code is 4385abc. The 36 authored scenarios are separate from the browser checks. They use fixed prior turns, so the endpoint comparison isolates one decision at a time. The unit chain also feeds each response back into the next request. No evaluation target is in an inference prompt.

| Measure | Before | After |
| --- | ---: | ---: |
| Detailed replies graded correct | 33/36 (91.7%) | 36/36 (100%) |
| False or incorrect claims | 3/36 (8.3%) | 0/36 |
| Missing answers | 0 | 0 |
| Controls | 9/9 | 9/9 |
| Absent evidence handled safely | 5/5 | 5/5 |
| Endpoint median | 2444.72 ms | 2.02 ms |
| Endpoint p95 | 4922.38 ms | 3367.76 ms |
| Requests using Qwen3.5 9B | 21/36 | 3/36 |
| Median for requests using Qwen | 3297.12 ms | 3367.76 ms |
| Browser checks | 3/12 | 12/12 |

The original failed case 1 with the wrong subject, case 13 with an incorrect imperfect stem despite giving the right final form, and case 22 with the wrong tense. The original plan passed the three exclusion checks only. Its generic text did not demonstrate active scheduling. The browser test uses one disposable profile and 12 correlated checks. The 450 previous component probes still pass on the same 438 cases.

These are single runs with one unblinded reviewer. A few short edit instructions resemble common follow-ups in earlier tests. The conversational histories are new. The sample focuses on verifiable edits, source limits and topic changes. It cannot establish an open-ended accuracy rate or real-world retention. Latencies are in-process endpoint times on the same Mac, excluding browser, network and speech. The model subset changed substantially and the longest new request took 6157.36 ms. The improvement comes from resolving more edits locally.

## Reproduction

Use the project environment, local Ollama with qwen3.5:9b, Chrome and the authorized local course. From an isolated checkout set PYTHONPATH to the checkout and PARLEO_EVAL_COURSE to the local course directory. Use the same frozen runner and fixtures in both builds.

- Run `python evaluation/memory/run.py private/new-run.jsonl` with a fresh output path. Read each full response against dialogues.tsv and PROTOCOL.md. Grade before recalculating totals. Raw runs stay local.
- Run `python evaluation/memory/browser.py`. The baseline deliberately exits nonzero when checks fail. Compare the final JSON object with browser.json.
- Run `python evaluation/memory/report.py` to validate the stored labels and gate. The report aggregates human grades and does not judge new replies automatically.
- Run `node tests/journey.test.cjs`, `python tests/run_teacher.py` and `python -m unittest discover -s tests -p 'test_*.py'`. Browser QA disables external providers. Topic isolation uses mock replies to inspect outgoing context. All learning records are disposable.
