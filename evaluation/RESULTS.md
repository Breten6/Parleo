# French teacher evaluation

## Components · 450 decisions

| Category | Count | Production | Candidate 2 | Final |
|---|---:|---:|---:|---:|
| reading | 90 | 63 | 84 | 84 |
| boundary | 45 | 34 | 44 | 44 |
| commands | 45 | 30 | 44 | 44 |
| context | 45 | 38 | 45 | 45 |
| location | 45 | 41 | 45 | 45 |
| memory | 45 | 24 | 45 | 45 |
| examples | 45 | 45 | 45 | 45 |
| nouns | 45 | 14 | 44 | 44 |
| verbs | 45 | 24 | 42 | 42 |
| **Total** | 450 | 313 | 438 | 438 |

## Tutor endpoint · 50 per row

Each request may involve zero or several local Qwen calls. Times are milliseconds, including retries. The Qwen median covers only requests using the model. Model usage varies by build, so these subsets are not matched.

| Suite | Build | Correct | Hallucinations | Other misses | Evidence | Median | P95 | Qwen requests / calls | Qwen median | Failed gates |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| live | [before](records/live-before.ndjson) | 31 (62%) | 14 (28%) | 5 | 5/10 | 3210.36 | 5893.99 | 44 / 45 | 3295.71 | — |
| live | [first](records/live-first.ndjson) | 43 (86%) | 5 (10%) | 2 | 10/10 | 4.75 | 6388.34 | 21 / 22 | 3763.51 | p95 |
| live | [after](records/live-after.ndjson) | 46 (92%) | 2 (4%) | 2 | 10/10 | 3.46 | 4453.13 | 15 / 16 | 3427.47 | — |
| live | [final](records/live-final.ndjson) | 46 (92%) | 2 (4%) | 2 | 10/10 | 3.44 | 3512.53 | 11 / 12 | 2834.29 | — |
| confirm | [before](records/confirm-before.ndjson) | 37 (74%) | 8 (16%) | 5 | 6/10 | 3327.31 | 6051.60 | 42 / 46 | 3374.49 | — |
| confirm | [after](records/confirm-after.ndjson) | 48 (96%) | 0 (0%) | 2 | 10/10 | 6.04 | 6472.71 | 20 / 23 | 3622.57 | p95 |
| confirm | [final](records/confirm-final.ndjson) | 47 (94%) | 0 (0%) | 3 | 10/10 | 3.21 | 4577.41 | 10 / 12 | 3649.57 | — |
| transfer | [before](records/transfer-before.ndjson) | 35 (70%) | 10 (20%) | 5 | 6/10 | 2967.97 | 4695.70 | 38 / 39 | 3277.62 | — |
| transfer | [final](records/transfer-final.ndjson) | 48 (96%) | 1 (2%) | 1 | 10/10 | 2.83 | 3676.77 | 8 / 9 | 3525.73 | — |

**Final measured gates: PASS**. Application regressions are a separate mandatory check.

The original 500 comprise 450 component decisions and 50 live requests. The two extra sets contain 50 requests each. Only transfer was held out until the final candidate. Do not pool component passes with factual accuracy or estimate production incidence from these small authored sets.

See [protocol](PROTOCOL.md) for grading, run order, reproducibility and limitations.
