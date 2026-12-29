# Verifying French explanations

## Release decision

The frozen candidate met the [predeclared gates](PROTOCOL.md). Local Qwen3.5 9B, digest prefix d63f830f28d5, ran serially with seed 41. The test used the tutor API through TestClient on this Mac. No model weights, quotas, learner data or external providers changed. The previous adaptive behavior remains enabled. Example retrieval remains off.

| Measure | Live code 79d84f2 | Previous study 90e39d2 | Candidate af82b6a |
|---|---:|---:|---:|
| Answer correct / 44 | 38 | 39 | 43 |
| Correct with supported reason / 42 | 19 | 25 | 34 |
| Correct answer with false reason | 6 | 3 | 1 |
| Any false explanation | 7 | 3 | 1 |
| Unwanted repeats / 7 | 3 | 1 | 0 |
| Intentional replay / topic switch | pass / pass | pass / fail | pass / pass |
| HTTP errors | 1 | 0 | 0 |
| Successful replies without inference | 15 | 16 | 34 |
| Calls including retries | 30 | 29 | 11 |
| Input / output tokens | 10614 / 1953 | 10903 / 1874 | 4199 / 795 |
| Total seconds | 185.080 | 190.673 | 73.421 |
| Median seconds | 4.577 | 5.371 | 0.004 |
| p95 seconds | 9.494 | 10.313 | 8.817 |
| Maximum seconds | 10.279 | 12.600 | 13.527 |
| Median on ten shared inference cases, seconds | 6.830 | 7.382 | 7.810 |

The latency reduction comes from resolving more requests locally. The common inference subset was slower at the median. The same ten requests took 68.945, 77.774 and 73.185 seconds in aggregate. This one serial pass does not isolate machine load, caching or sampling variance. Latency excludes the public gateway, browser, warm-up and audio. Incremental service charges were zero. Energy was unmeasured.

## Review

The 44 synthetic prompts were committed at 7334100 before changes. They cover A1–B1 in three languages with controlled prior turns. R36 and R37 test replay and topic switches without requesting a grammar reason. The author graded 103 unique input/output pairs with the variant labels hidden in text review. Style can reveal a variant. No independent human rater was involved. Results measure these targeted tasks only. They do not estimate learner progress, overall grammar accuracy or the accuracy of Qwen alone.

The marks follow the stable hash order in the review listing. P means full credit, V means an accepted answer with insufficient support, F means an accepted answer with a false claim, W means a wrong or incomplete answer, X means a wrong answer with a false claim and U means no answer. A trailing R marks an unwanted repeat. A new verb contrast counts as a teaching step. Swapping a noun while restating the same conjugation does not. These labels are research annotations and are never read by the tutor.

- R02 identified the imperfect in all three runs. Both older versions gave the present of ployer instead of plier. The candidate verified the alternative against the same lemma.
- R08–10 previously described only the finite verb. The candidate distinguishes a present verb from the near future or recent past construction. R19 previously returned a 409 on live code. The candidate retained future tense during agreement repair.
- R29 remains a false reason. Qwen called peindre a regular -re verb. The earlier study had the same error. Live code repeated the previous point without the false claim. The corrected form peignons has multiple possible lemmas. The contrast path declines ambiguous forms. The validator does not certify regularity claims. R40 still missed a possible subjunctive reading in a multi-part question.
- R15, R20, R25, R26, R39 and R44 had insufficient support. They include article choice, reference to an unrelated noun, omitted reasons and unmentioned alternative readings. Use a fresh independent set for future changes to these behaviors.
- Candidate tests include explicit wrong claims after correct answers, a retry followed by a safe refusal, preservation of authentic alternative readings, context boundaries, a new contrast and voluntary replay. The mock tests establish rejection behavior. Aggregate results cannot attribute all gains to the validator separately from deterministic answers.

## Reproduce

Run from the repository root with the project virtual environment active. The first command prints anonymized candidates. The second verifies matching fixture hashes, model, seed and score coverage.

    python evaluation/reasoning/score.py --review
    python evaluation/reasoning/score.py

For a new measurement use separate clean checkouts at the three commits, an empty local directory for results, the same local Ollama model and a local course directory. Set LIVE, PREV, CANDIDATE and PARLEO_EVAL_COURSE accordingly. The second and third runs both use the existing behavior-only harness switch. Application commit identifies the variant.

    mkdir -p private/recheck
    PYTHONPATH="$LIVE" python evaluation/reasoning/run.py A validation private/recheck/A.jsonl
    PYTHONPATH="$PREV" python evaluation/reasoning/run.py B validation private/recheck/B.jsonl
    PYTHONPATH="$CANDIDATE" python evaluation/reasoning/run.py B validation private/recheck/new.jsonl
    python evaluation/adaptation/blind.py private/recheck

Grade fresh outputs separately. The export script writes only to missing files. Never reuse these marks on new generations.
