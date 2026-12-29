# Explanation audit protocol

Freeze 44 synthetic inputs including history and reference criteria before implementation. The API receives only the payload. No retrieval, example or model training uses the fixtures. Grade distinct outputs by input with variant labels hidden. This is an author review, without a second human rater or a model judge. Do not use candidate outputs to adjust keys or implementations. Use separate invented development probes.

- Answer credit requires the requested judgment or correct form and preservation of meaning. Label ambiguous forms in context. A non-answer scores zero.
- Explanation credit requires a correct answer and a specific, accurate supporting fact tied to the form. A true answer with a false reason or an incorrect extra example fails. Also count explicit false explanations separately from missing or vague ones. Exclude R36 and R37 from reason grading.
- Count unwanted repetition on R29–35 if the tutor restates the preceding reasoning without a new contrast, step or clarification. Check R36 replay and R37 topic switch separately.
- Measure end-to-end API latency after warmup, median and nearest-rank p95, input and output tokens summed over attempts, calls and HTTP failures. Run the same local model, seed and serial runner. Compare the previous study and current main to the candidate.
- Release requires higher supported-answer count, no loss of answer accuracy, no increase in false explanations, fewer repeats and lower median latency against both references. Check tail latency, replay, topic changes, safety, regressions and product tests before shipping. A regression on a previously sound case needs investigation. This small targeted study cannot demonstrate global teaching quality.
