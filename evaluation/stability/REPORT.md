# Teaching and longitudinal stability trial

See the [grammar diagnostic](GRAMMAR.md), [four-arm teaching comparison](../adaptation/REPORT.md), [measurements by level and five-turn interval](MEASUREMENTS.md), [frozen protocol](PROTOCOL.md) and [extension rules](FOLLOWUP.md). No app version, model weights, production service or learner data were replaced.

## Method and scope

[Alignment Drift](https://aclanthology.org/2025.bea-1.6.pdf) simulates Spanish lessons with separate teacher and student histories. CEFR system prompts initially separate readability, syntactic difficulty and surprisal. The separation often shrinks across turns. The metrics disagree and short Spanish turns are a poor basis for claiming actual learning or calibrating French. We test for failure modes with scripted, fixed learners and the actual preceding teacher output, avoiding a second language model as either student or judge.

Three profiles each send 20 successive requests to the local teacher API. The browser history builder is used, including the eight-turn cap and truncation. These are API tutoring conversations, not a measurement of UI tool selection, a full course, human learning or cross-device retention. TestClient time includes local processing and model retries and excludes JavaScript fixture preparation and warm-up. All calls share the installed Qwen3.5 9B digest d63f830f28d5, seed 41, thinking disabled, default product decoding. Full input/output counts come from Ollama. No billed providers. Machine load, browser regressions in parallel and prompt caching make single-run timing descriptive. Very short medians reflect deterministic answers.

The protocol assigns one mark per unique item and reply, with variant labels removed. The implementing assistant assessed French, reasons, reference, fit and teaching behavior, without independent human grading of those outputs. Surface French can earn credit while the content or explanation fails. E applies to 32 reason-bearing turns. Empty replies fail all applicable positive criteria. Seven similar answers can include a valid repeat of a corrected form in response to why. The textual proxy is intentionally conservative. Requested replay and review are separately protected from the duplicate metric. All scores, including failures, remain available in the synthetic logs. The additional controls were frozen after observing the first two conditions. They form a regression comparison, not a second untouched population.

## App audit

Before this study the app already pruned topic changes, limited history, rechecked some grammar, selected a course scope, used reviewed grammar cards and allowed one repair pass on rejected drafts. Its independent practice reducer excluded hints, retries and open exams from mastery. Adding more classroom text globally would increase exposure to irrelevant context. The compact generator also repeated an A1 instruction after reading the actual level. The experiments address those issues without creating a new navigation surface.

A scoped message can carry one categorical practice signal. No raw private errors, names, history dumps or answers are copied into the example index. The signal supplies optional scaffolding only. The model has no grade-writing capability here. All three simulated practice streams used a different subject from the related dialogue or no matching term. **No related signal fired in the rolling set.** Treat the profile column as reducer integrity, not evidence of personalization effectiveness. Separate deterministic checks cover matching and unrelated prompts on three skills at seven checkpoints each, including hint, retry, two independent days and a later miss. Additional mocked API checks inspect all three signal values, reset behavior and actual CEFR instructions.

## Intervention sequence

- **Before** uses the behavior winner from the earlier trial. The original pre-study baseline is A in the separate four-arm comparison.
- **Frame** adds a compact instruction and tighter history selection. Q rises by two, but one repeated response becomes a 409 with no answer. It fails the grammar gate. The same loss persists under **joint**, even with better task success.
- **Continuity** adds exercise re-verification to Before without the broad frame. It re-derives the target from learner text, accepts a bare confirmation only after independent proof and preserves requested replay. Task success rises from 52 to 54 of 60, context misses fall from four to two and requested replay goes from 2/3 to 3/3. Transfer rises from 3/8 to 7/8. Reason accuracy stays at 27/32. In one construction review the model incorrectly labels the present auxiliary as imperfect. This is a serious remaining weakness.
- **Joint** adds the broad frame to Continuity. It reaches 56/60 but loses a reply. The broad frame was removed.
- **Level** returns to Continuity and fixes the hardcoded CEFR conflict in the short-answer path. Only a matching practice record can add one extra guidance sentence. The measured improvement here is from the level change. Task success is 56/60, correct reasons 28/32, adaptive responses 6/6 and exact replay 3/3. The number of accidental similarity flags stays at 7/54. P95 rises to 9.073 s from 6.910 s. There is no consistent speed advantage.
- **Final** adds a conservative recovery path. A stale assistant message may be contradicted by rechecking a single earlier student correction with the local proof engine. The old reply is never itself a key. The misleading-history control used to end in a 409. It now returns the independently supported form. This takes transfer from 7/8 to 8/8 on a regression set that is no longer blind to development. In addition, 36 combinations of language, false prior and input passed an offline proof test. A final intent guard honors explicit refusals of hints and stops old scaffolds on new named subjects. This guard was tested separately after inference. None of the frozen trial questions triggered it.

## Final replay and limits

The final full replay reproduced **56/60** task successes, 2/60 context misses, 6/6 changed explanations on confusion, 3/3 requested repeats and 60/60 correct reducer states. Reasons earned 29/32 and fit 58/60. Input tokens fell from 13,700 to 12,684 and generated tokens from 986 to 939. Total measured time rose from 153.062 to 161.094 seconds and p95 from 6.910 to 8.444. The final five-turn blocks each reached 14/15, with A1 at 18/20 and A2 and B1 each at 19/20.

A1 turns 5 and 6 and B1 turn 13 remained failures. At A2 turn 17 the replay explained the construction correctly. At turn 18 it replaced a valid sentence with a paraphrase without acknowledging the original. Identical totals conceal different errors. The recovery guard concerns the mismatched-history control. Do not credit it with changes on unaffected open generations. A small trial at one seed cannot guarantee reproducibility under load. The study supports local experimentation only.

## Interpretation

The first 60-turn run and the Level run differ most at turns 11–15 (12 to 14 successful responses out of 15). Both have 14/15 in the final block. Fifteen tasks per block, changing content, one trajectory per level and repeated prompts are insufficient for a trend or significance claim. This is not a claim that drift is eliminated. Main residual failures on the Level run were an acknowledgment without advancement, a question about age instead of a first-person age statement, a false tense explanation and a categorical claim about French meal vocabulary. Difficulty fit is coarse and ceiling-limited. A1 review errors still occur. The fixed profiles measure no real retention. The teacher can also miss a correct cue when an elision needs a hint. The adaptation trial shows a reduction in joint explanation quality for one arm even as behavior improves.

The most useful next experiment would check each claimed verb tense, person and rule trigger against the observed French span, then allow a single bounded revision with explicit abstention for ambiguous forms. Include independently graded open responses, balanced Québec and European registers and new learner trajectories with matching evidence. Validate gains on both prompt orderings and longer live sessions before considering any release. The cross-item demonstrations failed the acceptance rule and stay disabled. No justified training corpus or evidence supports SFT or LoRA here.

## Change log and reproduction

|Commit|Role|
|---|---|
|79d84f2|Original checkpoint, also checkpoint/before-teaching-adaptation|
|bfa39c2|Freeze teaching tasks and gate|
|4f8b5b0|Adaptive feedback|
|0a9f78c|Optional reviewed examples, experimental only|
|a5957d2|Freeze paired and longitudinal protocols|
|4952a47|Teaching study and longitudinal baseline|
|e17ee3d|Broad frame trial|
|88d94c7|Grammar results and human reference probe|
|37b199c|Initial dialogue scores and frozen transfer items|
|fe9d661|Continuity with --without-frame|
|3bbc24a|Second cue and acceptance UI|
|4c2663b|Textbook regression fix, joint condition|
|4402899|Narrow level binding with relevant practice evidence|
|c814c99|Grammar and intermediate stability report|
|8c0be90|Rechecked recovery, final inference|
|646527d|Explicit topic and negative-hint guard|

With the project Python environment active, run these offline commands from the repository root.

```sh
python evaluation/adaptation/report.py
python evaluation/stability/score.py
python evaluation/stability/tables.py
python evaluation/adaptation/blind.py evaluation/stability/sessions
```

For new inference use the same study script with the root of a clean recorded checkout on PYTHONPATH. Run from the corresponding working tree for the JS history implementation. Use separate file paths for each run. The historical --without-frame switch applies only at fe9d661. Use the locally installed model and a locally mounted course. Regrade fresh outputs and preserve the committed logs.

```sh
export PYTHONPATH="$PWD" PARLEO_EVAL_COURSE="$PWD/private"
python evaluation/stability/pairs.py /tmp/new-pairs.jsonl
python evaluation/stability/dialogues.py B validation /tmp/new-dialogues.jsonl
python evaluation/stability/transfer.py B validation /tmp/new-transfer.jsonl
```

The optional non-commercial reference probe accepts a separately obtained licensed test split as its first argument and a new local output path as its second. No login, private data or external inference is needed. See research.py for attribution and the pinned URL.
