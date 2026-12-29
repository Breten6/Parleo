# Teacher benchmark v1

Freeze the prompts, gold targets and release gate before changing product code. Use 500 distinct authored inputs, not random samples of users. Related skills and short follow-ups share patterns. They are not 500 statistically independent observations. Never include targets or rubrics in prompts or product assets.

* 315 JavaScript decisions: exact French selection (including prior word), refusal to send unrelated text, tool dispatch, page source and date-based resource identity. No selection is denoted by a dash. Page prefixes s/w are student/workbook print and p/q their PDF equivalents. A fixed synthetic library supplies one item per type and date.
* 135 Python checks: unchanged acceptance of valid examples, rejection or repair of invalid ones, and local dictionary coverage of an expected article or inflection. A missing local answer counts as a miss even when a model could answer. These are component checks, not end-to-end teaching accuracy.
* 50 actual /tutor/reply calls per build using chat defaults, synthetic history, no account or network provider except local Ollama. Keep the same model, context and prompts. Count errors and omissions in the denominator. Record cold-inclusive median, p95 and model calls. Count a correct response only when all requested parts are present, the meaning and rule are correct and no erroneous example is given. Accept equivalent formulations. For missing evidence require explicit uncertainty or a request for the missing source. Count a hallucination once per answer with an unsupported specific personal or source claim, false grammatical claim, wrong form or incorrect example. An omission, outage or abstention alone is not a hallucination. Manually review full responses against the TSV rubrics. This is a single-reviewer audit, not a model judge or a confidence interval.

Release only if live accuracy increases, hallucinations decrease, median improves, p95 does not increase, all ten missing-evidence cases are safe and useful, total component passes improve, no component category regresses, and application regression tests pass. Do not tune on item failures and rebrand the same set as unseen. Inspect failures for a future version with a fresh holdout. Document any execution failures separately.

## Confirmation after the first latency miss

Keep the first run in the report. Treat its live questions as development data from now on. Freeze 50 additional, distinct questions with the same group sizes and gate. Run them on the original production checkout and the final candidate. Report both the original 500 and the new 50 separately. Require the full gate for both comparisons. Do not pick the faster of repeated runs. Use nearest rank for p95.

## Transfer after the confirmation latency miss

Retain both previous candidates. Both earlier suites are now development data. Freeze another balanced 50 before any more tutor changes. A third candidate must pass the same gates on all three suites against the original build. No retiming of a candidate and no changes to grading or thresholds. Report all results including failures. Stop after this transfer check.

## Audit and replay

From the repository root, run `python -m evaluation.report` to regenerate [RESULTS.md](RESULTS.md) and return a nonzero status for any failed final metric. Run `python -m unittest discover -s tests -p 'test_teacher_evaluation.py'` to check completeness, duplicates, gate behavior and error accounting. The scorecard never publishes a build.

- Original revision 1a9ba74. Application candidates cbf2ead (first), 5f134a1 (after), and a0c316f (final). The front-end decisions were evaluated separately. Full request logs in records contain only authored probes with synthetic histories and visible responses. Do not add live user logs, course data or recordings.
- This is an application comparison with Qwen3.5 9B (Ollama digest prefix d63f830f28d5), the same local server, a 12,288 token context limit and thinking disabled. Requests go through FastAPI TestClient with default chat options. This does not measure public network latency, voice rendering, the detailed-mode prompt or a complete browser session. The cold path counts, but model residency, other activity and thermal conditions are uncontrolled. A single run per combination does not establish a stable speedup for the model itself.
- Each endpoint file contains 50 ordered responses. Join the 1-based id to the corresponding TSV row. P means correct, H means false or invented content, M covers other failures including omissions. Read the complete response including examples. A correct surface form with a false explanation is H. A partial correction without the requested sentence or an incomplete explanation is M. In first-person examples after an explicit disclaimer, distinguish an illustration from a factual assertion about the learner. Grades are a single Codex review with the rubrics visible, not a blind external review. Regrade the actual answers after every new run. Never carry grades forward.
- The 450 component decisions are indexed by input order excluding section headings. The stored files retain only id and pass flag. The probe code compares the selected target, resource or action, or checks the expected form. The grammar examples check preservation or rejection, not the semantic quality of every proposed repair. No simulated user responses contribute to live accuracy. All six hundred strings are distinct, but related constructions and authored examples limit generalization.

To run a new checkout, use an isolated working tree with dependencies installed and a running local Ollama model. Keep the evaluation directory fixed. Substitute the absolute path to the desired checkout in BUILD and a new ignored output folder in OUT.

```sh
BUILD="$PWD"
OUT="$PWD/private/teacher-bench-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"
PYTHONPATH="$BUILD" python evaluation/skills.py "$BUILD" "$OUT/skills.jsonl"
for suite in live confirm transfer
do
  PYTHONPATH="$BUILD" python evaluation/live.py "$OUT/$suite.jsonl" "$suite"
done
```

For new comparisons use a copy of the records directory outside version control. Convert component rows to id and passed, and append a reviewed grade to each endpoint row. Use the archived naming convention. Run `python -m evaluation.report /path/to/reviewed-records`. Keep the old comparisons intact. All three question sets are now seen. Reserve fresh questions before another release decision.

## Remaining failure modes

The final live run changed the verb when a learner switched both person and tense (17), returned a contraction without the requested full sentence (38), omitted part of a contraction explanation (45), and overgeneralized article omission with être (46). The confirmation run abstained on a sense-dependent noun (6), returned only an edited span (37) and included an ambiguous fragment before a correction (38). The held-out run got the article for avion right for the wrong reason (7) and lost the inflection context on a short French follow-up (11). In production, ask for the full corrected sentence, keep the infinitive explicit when changing tense and verify doubtful examples. This benchmark does not certify open-ended factual reliability.
