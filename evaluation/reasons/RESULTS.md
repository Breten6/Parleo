# Correction and teaching review

## What changed

The baseline is bf1bbd2 (v0.1.127). The frozen candidate is 77cef08. Qwen3.5 9B remained unchanged throughout. A conservative local reviewer reconstructs a supported edit from French morphology, validates the entire resulting line and explains the governing fact. It can reject a generated draft for a conflicting fact or a high-confidence topic mismatch. A rejection permits one revision before an uncertainty response. There is no automatic mastery update.

## Paired evaluation

The first 72 questions were committed in 992aa28 before implementing the routes. Another 24 conversational stress cases were committed in fab2598 after the initial implementation and before the informal-request extension. Neither file was used to train the topic model. One developer wrote the cases, saw the prompts and graded the answers manually. This is an internal, targeted test with recurring grammar patterns. It is not blind, independent human adjudication or a representative estimate of open-ended French teaching.

| Measure | 72 baseline | 72 candidate | 24 baseline | 24 candidate |
| --- | ---: | ---: | ---: | ---: |
| Correct primary answer | 61 | 72 | 19 | 24 |
| Correct primary and appropriate explanation | 23 | 70 | 9 | 22 |
| False teaching assertion | 14 | 0 | 8 | 0 |
| Correct primary with false assertion | 7 | 0 | 7 | 0 |
| Control passes | 6 | 6 | 4 | 4 |
| Endpoint median in ms | 3702.861 | 2.700 | 5883.881 | 3.274 |
| Endpoint p95 in ms | 7578.504 | 2882.787 | 13485.704 | 3560.313 |
| Turns invoking Qwen | 53 | 4 | 22 | 4 |
| Qwen subset median in ms | 4437.347 | 4416.398 | 6502.157 | 3380.564 |
| Qwen subset p95 in ms | 9248.035 | 8518.187 | 13485.704 | 5550.039 |

Combined across the two sets, 80/96 primary answers became 96/96, joint passes rose from 32/96 to 92/96 and observed false claims fell from 22/96 to 0/96. Fourteen baseline errors had the requested answer alongside a false assertion. In-process median fell from 4,124 ms to 2.7 ms and nearest-rank p95 from 10,243 ms to 3,560 ms. Both groups independently passed the predeclared gates. Time covers the local FastAPI request including any model retries. Network, browser, speech and production traffic are outside this measurement. The faster median comes from local handling. The remaining eight inference turns were controls, with a pooled median of 3,951 ms. Inference subsets have different composition and do not establish a faster or more accurate underlying model.

A and R denote primary and rationale passes. H denotes a false teaching assertion, M a miss and AH a correct primary with a false assertion. A rationale can fail for missing detail or French wording without making a false factual assertion. Controls allow concise direct answers. The initial four rationale misses were French metalanguage with missing elision in three replies and insufficient detail about the exceptional plural suffix in one. A separate regression run after revising the templates and example prompt is retained in both recheck files. The four misses were individually rechecked. No first-run scores were replaced. Recheck p95 was 6,473 ms and 3,994 ms respectively under concurrent test load.

## Training and limits

The exported snapshot used 54 authored anchor phrases and 1,399 accepted, deduplicated synthetic paraphrases from 2,067 local generations. Online softmax training ran in 2,095 blocks with 37,710 replay updates in addition to warm-up and accepted-example updates. The frozen file contains 1,785 feature vectors. No course pages, learner data, speech or test prompts were used in training. Only model-generated reformulations of authored anchors and the anchors themselves train the classifier. Training after export stays local and is not hot-loaded.

The classifier predicts six topics, without certifying correctness. It is used to flag unrelated explanations on supported corrections that reach the generator. On 24 paired development probes, the fact checks caught 24 deliberately false reasons. Adding the classifier caught 18 of 24 unrelated reasons compared with zero without it. None of the 24 valid reasons were blocked. These are development results. Six unrelated explanations still escaped this check. Open writing, complicated clauses, ambiguous senses and less familiar follow-ups can still be wrong. The guard is not a comprehensive verifier of free-form text. A useful next test is a blind collection of natural corrections reviewed by a French teacher.

## Reproduction

Run from the repository root with its Python environment and PYTHONPATH=. Use python evaluation/reasons/report.py for the stored first pass, python evaluation/reasons/contrast.py for the development comparison and python -m unittest discover -s tests for regression. Use python evaluation/reasons/live.py private/new.ndjson and python evaluation/reasons/live.py private/new-chat.ndjson conversation with the local Qwen model for fresh runs. The runner uses synthetic data, creates files exclusively and does not contact a cloud provider. Compare corresponding rows using PROTOCOL.md. For a new training experiment run python evaluation/reasons/train.py private/new-training --until EPOCH_SECONDS. The earlier of that absolute deadline, nine hours and a STOP file in the run directory ends the loop. Use freeze.py with a checkpoint path and a new output path, and evaluate before installing any new weights.
