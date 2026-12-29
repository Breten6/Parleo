# Course and teacher evaluation

The release baseline was main at 508a985 (v0.1.117). Work ran in an isolated checkout with the same local qwen3.5:9b. The endpoint prompts and rubric were committed at d00003d. The tool fixtures and fingerprint were frozen at be8045b. See [the protocol](PROTOCOL.md).

| Paired metric | Baseline | Candidate |
| --- | ---: | ---: |
| All checks passed | 847/1000 | 987/1000 |
| All checks with false assertions | 9/1000 | 4/1000 |
| Full endpoint replies correct | 82/100 | 92/100 |
| Full endpoint replies with false claims | 9/100 | 4/100 |
| Missing, incomplete or failed replies | 9/100 | 4/100 |
| Tool checks passed | 765/900 | 895/900 |
| Tool false assertions | 0 | 0 |
| Endpoint median | 2833.56 ms | 3.51 ms |
| Endpoint p95 | 9630.54 ms | 5935.81 ms |
| Requests needing inference | 61 | 32 |
| Inference subset median | 3993.25 ms | 3926.58 ms |
| Inference subset p95 | 13306.20 ms | 14851.70 ms |

| Endpoint group | Correct before | Correct after |
| --- | ---: | ---: |
| Gender and morphology | 18/20 | 20/20 |
| Contextual edits | 15/20 | 19/20 |
| Repair | 13/20 | 15/20 |
| Evidence boundaries | 18/20 | 20/20 |
| Teaching | 18/20 | 18/20 |

The numerical gate passed. All 130 newly supported tool cases concern navigation, time or exam scope. The other 770 checks passed on the same 765 cases. Four transcription fragments were unrecognized and one noun had no resolved gender. The 450 earlier tool cases retained all 438 previous passes. The browser suite also assembled all 60 scopes in the real edition, checked item counts, answer acceptance and scope containment, and exercised a new multi-lesson assessment through the composer.

## Interpretation

These are 1,000 separately scored inputs with distinct expected results per case, including templated probes. This is a developer-visible regression suite. It is not a blind estimate of the model's general accuracy. Many questions share structures, some retrieval oracles depend on the same edition, and the implementer graded both sets of replies. The 100 detailed scenarios have fixed histories and a single run each. The tools use programmatically supplied expectations. The full requests use the in-process tutor endpoint, including routing, verification, inference where needed and failures. These timings exclude browser, network, speech and course-map load. More requests resolve locally, driving the large median change. The smaller, harder model subset has a longer tail. There is no demonstrated improvement in model latency.

The candidate reply run used d6961bb. During integration a pre-existing multi-turn contraction test caught a regression. d0985f9 restored the complete explanation for why-questions. Replaying all 68 local resolutions with inference blocked changed only case 96, which still passes. The original paired scores and timings were retained. The final 900 tool grades were replayed and matched case by case.

The four remaining false claims are in 33, 49, 50 and 54. One correct plural has an incorrect explanation, and three determiner or number corrections are wrong. Missing and incomplete cases include HTTP 409, HTTP 503, a refusal and ambiguous teaching language. See per-case notes in the NDJSON files. No personal evidence was invented by the candidate in the evidence group. No scores measure long-term learning gains, official test performance, audio fidelity or full-page image recognition.

## Reproduction

Use a private output directory, the project Python environment and Node, with PYTHONPATH pointing to the checkout. Set PARLEO_EVAL_COURSE to the authorized local data directory for the edition. Run the frozen scripts with separate new output filenames for each build. The live runner needs local Ollama. Only grades, group names, timings and synthetic case metadata belong in Git. Keep raw outputs private.

```sh
python evaluation/course/live.py private/open-run.jsonl
python evaluation/course/tools.py private/tools-run.json
python evaluation/skills.py . private/legacy-run.jsonl
python evaluation/course/report.py private/legacy-run.jsonl
python tests/run_teacher.py
```

Review live outputs against open.tsv following PROTOCOL.md. The report uses the stored human-readable verdicts. A new live run does not silently replace them. Running report.py without a path checks the stored 1,000-case comparison alone. Browser and legacy checks remain separate gates.
