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
