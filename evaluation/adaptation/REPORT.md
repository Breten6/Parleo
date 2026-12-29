# Teaching behavior and retrieval trial

## What transferred

[GuideEval §4.4 and Appendix F](https://aclanthology.org/2026.findings-emnlp.1588.pdf) separates noticing a correct or erroneous attempt from advancing after understanding or reconfiguring help after confusion. Its generation templates contrast generic elicitation with explicit process rules. The evaluator distinguishes explicit, implicit and absent feedback, checks real progression or reduced burden, and considers the cognitive demand of prompts. Rule prompting alone is limited. Response-only SFT can hurt, KTO has mixed gains, DPO improves most dimensions, and process-distilled supervision is particularly promising on success and error. These are math tutoring behaviors. Neither student learning nor French teaching follows from those results. Here an explicit request for a solution takes precedence over default elicitation.

[ShAnEL-2, Table 3](https://aclanthology.org/2026.lrec-1.538.pdf) compares instructions plus item, response and solution against adding lesson theory or four graded responses to the same item from other learners. Accuracy/error recall for Gemma 3 27B go from .83/.90 to .83/.92 and .90/.95 respectively. For 4B they go from .78/.67 to .73/.07 and .87/.89. Only 15 learners, three languages other than French, binary grading and access to same-item examples limit transfer. Our closed set contains 11 independently authored analogies with source links to [UT Austin grammar](https://www.laits.utexas.edu/tex/gr/pre2.html). It retrieves up to two by topic, error, level and overlap, excludes exact matches and allows one short overlapping line from a selected hash-checked lesson. No user submissions enter the bank. This tests weaker cross-item transfer. No independent language teacher has certified the set.

## Starting point and decision

The starting app already had eight-turn branch history, topic heuristics, level prompts, lesson and page evidence, local grammar cards, morphology, correction proofs, bounded validation and practice records separating hints and retries. Chat could reproduce a previous correction without changing the help. B rechecks a learner attempt, affirms supported forms, shows local edits, contrasts alternatives on confusion and offers a transfer task on understanding. Explicit hints and direct queries take precedence over guided defaults. A conversational acknowledgment never updates a score.

The [protocol](PROTOCOL.md) predates changes. The study author reviewed unique answers with arm labels masked, after inspecting development output. Some phrasing is recognizable. These are assistant judgments with no independent human sign-off. No self-grading by Qwen. The columns below exclude unrelated tasks according to the protocol. Q requires the requested repair or verdict. L locates the error. R/S/E measure a sound, specific and accessible reason. J requires Q plus all three. H flags false claims including misleading hints. O counts overcorrection and Y explicit acceptance. P counts changed teaching on confusion or repeated error. T counts repeated text. C is context success.

|Validation|Q /29|L /12|R/S/E /23|J /23|H /36|O, Y /11|P /6|Advance /2|Hint /1|C /18|T /18|
|---|---|---|---|---|---|---|---|---|---|---|---|
|A original|24|9|17/15/17|12|6|0, 6|2|0|0|13|3|
|B behavior|24|8|15/14/15|11|4|0, 9|6|2|0|16|1|
|C retrieval|24|9|16/15/17|12|5|0, 6|2|0|0|13|3|
|D combined|23|9|14/13/15|10|4|0, 9|6|2|0|15|1|

|Validation|Total s|Median s|P95 s|Model calls|Input tokens|Generated tokens|Returned retrieval traces|
|---|---|---|---|---|---|---|---|
|A|111.344|2.694|8.437|24|7995|1011|0|
|B|79.639|0.008|7.910|18|6762|846|0|
|C|99.649|2.532|8.328|25|9259|1043|8|
|D|83.415|0.007|8.539|19|7986|834|7|

All 144 validation requests returned HTTP 200, including abstentions. Zero-inference bypasses explain B and D medians. Provider counts include retries. All work was local, no billed calls, electricity unmetered. Single sequential runs can have warm-cache and load effects. No returned trace contained a course line, so no inference about textbook benefit. The app's existing dedicated textbook retrieval remains separate. On development A/B/C/D scored 6/7 each on Q, 4/5/4/5 out of 7 jointly and 0/2/0/2 out of 2 for changed help. Development timing was exploratory, with a capability probe during C.

Under the prespecified adaptive gate B qualifies for stability testing. Both matched contrast groups show four moves only with the behavior intervention. There is **no general grammar improvement**. B loses a joint explanation and a location. C gives no repeatable boost and D loses an answer. Retrieval remains off by default. Keep experiments isolated from production. No basis for fine-tuning or releasing a broad language-quality claim.

## Failures worth reproducing

- A loses the intended meaning of taking coffee versus liking coffee in 34 and gives a verb hint for an elision in 29.
- B recovers the preference distinction, yet 11 still mixes a correct contraction with faulty reasoning, and 18 mishandles plural apples.
- C still misdirects the hint in 29 and interprets consumption as preference in 34.
- D retains a wrong sense in 34. Neither combined retrieval nor the behavior prompt guarantees a correct account of the subject in 36.
- All conditions fail the direct follow-up in 30. A generic explanation in 17 or 35 earns no repair credit. A correct output alone cannot rescue an erroneous rule.

## Reproduction

Run from the project root with the project virtual environment active and local Ollama serving qwen3.5:9b. Run `python evaluation/adaptation/report.py` for the stored results. `python evaluation/adaptation/blind.py evaluation/adaptation/results` prints the response order for marks.txt. A dash means no positive or negative flag. P also marks successful hints and advances. The records include the checkout, seed, model digest and case hash. For fresh runs set PYTHONPATH to a clean checkout of the recorded commit, PARLEO_EVAL_COURSE to the local course directory and run `python evaluation/adaptation/run.py B validation /tmp/new-B.jsonl` from this study checkout. Substitute the appropriate arm and split. Keep outputs separate and rate all new replies again.
