# Teaching verification and pronunciation trial

## What changed

The teaching runtime in 3e3e836 uses 26 local grammar cards across three explanation languages. Retrieval is driven by the active question or a narrowly matched prior construction. Each citation is limited to an allowed grammar section. A new reply on an edited branch follows its parent chain. Old linear imports still work. Single-clause edits require a unique compatible verb analysis and retain the remainder of the sentence. For other cases, local Qwen3.5 9B remains available.

The default teaching route asks for only the relevant output. French examples are parsed locally and checked against selected Grammalecte findings and subject forms. Selected noun gender claims, vowel claims and invented numeric details have independent checks. Repair gets one attempt. Some unsupported grammar questions get an explicit uncertainty response. Passing a check does not certify meaning or establish that every statement is correct. The checks do not validate all possible grammar, translation, context, pronunciation, textbook or screenshot answers. A false positive can prevent a correct example from appearing.

The pronunciation guide in 0a99725 uses a small authored set plus general phrase and phoneme cues. Click an underlined IPA, play in the selected voice, slow down or save for local review. No speech is requested just by showing a guide. Sessions using Forvo keep their existing manual search. The separate 4aa6d79 development change checks compound ages, hunger and thirst expressions, dictionary ligatures and Markdown-wrapped claims. Neither later commit was present in the frozen comparison.

## Protocol

The 40 new turns include 16 follow-ups across eight three-turn exchanges and 16 singles. They use Chinese, English and French, with a mix of explanations, ordinary requests, incomplete evidence and topic changes. The set was written after freezing both builds. Tests check prompt disjointness and family separation. This is a targeted set by the implementer and not a population estimate. An author who recognizes a style may infer which arm produced it. Review is by Codex, without independent human certification. No private learner conversations or reference answers were injected.

Both runs used Chrome against local accounts on temporary databases with external services disabled. The control ba6a1f4 preceded candidate 3e3e836 on the same machine. Both used Ollama 0.40.24, qwen3.5:9b digest d63f830f28d5, seed 4027 and the same evaluator files from 28f22b6 on upgrade/verified-grammar. Parallel browser and unit checks may affect timings. Latencies measure the whole application including responses that bypass inference.

The frozen gate requires at least 40 turns, 80% usable, at least 10 percentage points gained, at most 5% unsupported claims, fewer claims unless both have zero, no increase in request failures and no decrease in usable follow-ups. Review new automatic warnings and material teaching regressions. A wrong reason fails even with a correct final result. A vague refusal to an answerable question fails. Preserve all turns.

## Reproduction

Use isolated checkouts with the same existing local environment. Copy the evaluator package from 28f22b6 into each checkout. Set PARLEO_EVAL_COURSE to the existing private course directory, without adding it to version control. Use a fresh name for each new run. Run each comparison command in its own checkout.

~~~sh
export PYTHONPATH="$PWD"
python -m evals.run_eval verified --run verifyAControl --minutes 45
python -m evals.run_eval verified --run verifyACandidate --minutes 45
# In the candidate tree, after collecting both private run files and metadata
python -m evals.teaching_gate verifyAReview verifyAControl verifyACandidate
# Mark all replies in the masked local sheet, retain failures and justify rejections
python -m evals.teaching_gate verifyAReview verifyAControl verifyACandidate --score
~~~

For the combined preview use the [developer preview](README.md#isolated-developer-preview) with the shared Python environment. From this nested Mac checkout use the following command, then sign in at http://127.0.0.1:18769/#chat as preview using the temporary password chosen at startup.

~~~sh
PYTHONPATH=. ../../.venv/bin/python tests/tutor_preview.py --course-root ..
~~~

## Engineering checks

- Python discovery with the test_*.py pattern passed 122 tests on the preview. Syntax checks and ten Node test files passed. Run tests/language.test.cjs in the browser suite.
- On the evaluation branch, 22 evaluator tests, three gate tests and the new independent suite validation passed.
- Chrome passed 42 suites via evals.browser_suite, using simulated speech and temporary users. The reading-list, phrase, side and continuity suites passed again after guide cancellation changes. The list flow checked 320, 375, 390, 430, 768, 1280 and 1440 pixel widths, saved state, simulated speech outage, Forvo and cancellation. The separate evals.check_grammar check passed three persisted citations and the no-source path.
- Generated a local practice page and MP3 from seven Thomas recordings. Muted Chrome completed sequential playback and a slow replay. No live Google synthesis, real phone, microphone, production restarts, private uploads or external repository pushes were involved in QA.

## First independent result

| Measure | ba6a1f4 | 3e3e836 |
| --- | ---: | ---: |
| Usable turns | 15/40 | 30/40 |
| Unsupported claims | 12/40 | 3/40 |
| Other incorrect output | 2 | 4 |
| Instruction or format failure | 11 | 2 |
| Missing answers | 0 | 1 |
| Usable follow-ups | 5/16 | 11/16 |
| Automatic checks passed | 36 | 36 |
| Model calls | 41 | 28 |
| Median / p95 seconds | 13.253 / 20.483 | 1.836 / 8.044 |

**Hold.** Usability was 75%, unsupported claims 7.5%, and a duplicate block interrupted an English negative edit with HTTP 409. The added warnings concerned that edit, the next pronoun change, an English translation and a question about work. The one newly failed answer asserted that impersonal il replaces the verb. Other failures included ambiguous age interpretation, an incorrect explanation of a quantity pronoun, a missed language example, a substituted pastry and a malformed restriction. The 37.5 point gain cannot compensate for the failed checks.

Repairs in e3bd7dd and 6ee8b7d expanded evidence matching, preserved negation, checked spoken versus written restriction forms, protected follow-up translation from a previous failure message, and clarified the bakery vocabulary. Replaying verify-05, 06, 08, 12, 13, 18, 23 and 24 after the first repair produced 12/14 clean automatic checks. The final replay produced 14/14. Reading the replies confirmed the corrections. The first replay still had a misleading impersonal explanation and a wrong pastry despite passing their automatic checks. These replays never replace the masked score.

## Combined comparison

A second unseen set was written after freezing 6ee8b7d, including the pronunciation UI. Run the same commands with suite combined, evaluator a8da849, prefix releaseTest and this combined commit as candidate. This adds 40 distinct turns with 16 follow-ups. Both suites, all three gate tests and 22 evaluator tests passed. The combined source passed 125 Python tests and ten Node suites.

| Measure | ba6a1f4 | 6ee8b7d |
| --- | ---: | ---: |
| Usable turns | 15/40 | 36/40 |
| Unsupported claims | 18/40 | 1/40 |
| Other incorrect output | 1 | 1 |
| Instruction or format failure | 6 | 2 |
| Missing answers | 0 | 0 |
| Usable follow-ups | 6/16 | 15/16 |
| Automatic checks passed | 35 | 38 |
| Model calls | 40 | 22 |
| Median / p95 seconds | 13.384 / 18.512 | 1.637 / 5.286 |

Every numerical check passed. The change in judged usability was +52.5 percentage points. There were no usable-to-failed pairs. Two new machine warnings required review. The first was an unnecessary clarification on a quantity expression with a contrastive pas. The second invented a pronoun in a missing sentence. Two more failures emerged in reading the replies. A placement rule omitted why written negation uses two parts. One of two examples labeled as plural contractions did not contain the requested form. These are genuine failures, counted above.

**Hold 6ee8b7d.** After unmasking, commit 5330b66 added missing-evidence handling, disambiguated pas, paired a plural contraction with its actual sentence and expanded the negation explanation. A six-turn replay passed all six automatic checks. The language of one French grammar question still followed the Chinese UI. Commit c1490e0 fixed question detection after a sentence. The results below are regression data on seen items. They are excluded from both independent scores.

## Rechecking the integrated build

Use the evaluator from a8da849. The browser runner also lists a material test specific to the evaluation branch, absent from the application checkout. Select the 42 shared suites explicitly. It is important to run these against disposable accounts. Both the earlier and final browser suites use a simulated speech service. An earlier combined run had an eight-second login timeout in accounts and passed 41/42. The unmodified accounts test passed three times alone with the same limit.

~~~sh
python -m unittest discover -s tests -p 'test_*.py'
git ls-files -z '*.js' '*.mjs' '*.cjs' | xargs -0 -n1 node --check
for f in tests/*.test.*js; do
  case "$f" in *language*) continue ;; esac
  node "$f" || exit 1
done
python -m evals.browser_suite actions chat language.test contrast forms french-tools references repetition controls recovery tabs history book catalog sync history_sync progress columns_live coaching context scope reading-list writing phrase workbook selection focus side studytools chat-images continuity diagnostics glossary language lookup practice studio matrix chat_space accounts remember search_perf
python -m evals.check_grammar
python -m evals.run_eval combined --run releaseRegression --minutes 35
~~~

On c1490e0, the complete combined replay passed 40/40 automatic checks with 20 local model calls, 1.145 s median and 6.6 s p95. Five answers changed. I reviewed the four repairs above and the regenerated explanation of y. The two original warnings cleared, the missing sentence now triggers a clarification, and both plural examples contain the intended contractions. The French quantity question now gets a French answer. The 14-turn first-suite replay also passed 14/14, with six local model calls. Neither replay estimates performance on new prompts.

All 127 Python tests, JavaScript syntax checks, ten standalone Node suites, three saved-source checks with an empty control and the separate authenticated release browser check passed. The browser reported v0.1.87 before and after login. No production account was needed. A later unseen comparison should stress non-adjacent references, competing antecedents, valid counterexamples and compound tenses. Collect new learner examples only with consent.

The final shared browser run passed 42/42, including accounts, remembered sessions, chat continuity, reading lists, side chat and search. The original timeout was not extended. Release decision for c1490e0 follows the second independent gate and review of both repairs and regressions. See STATUS.md for live checks.
