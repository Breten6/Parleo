# Independent French grammar diagnostics

## Three tasks, three different measurements

[QFrBLiMP](https://aclanthology.org/2026.findings-eacl.224.pdf) has 1,761 pairs across 20 phenomena, derived from an official Québec reference and judged by native speakers. It compares length-normalized sentence perplexity. Inflection and spelling can be much easier than lexical or syntactic dependencies. The edited pedagogical examples, possible pretraining contamination and regional norms limit generalization. In particular, a correct likelihood ranking need not imply a true explanation.

Local Ollama returned one generated log probability for a six-token input and one generated token using raw generate. Its OpenAI-compatible completions interface returned no input-token scores with echo enabled. The selected backend therefore could not score the entire supplied sentence. We used shuffled judgments. No paper perplexity, training, distillation, or insertion into prompts outside evaluation.

1. **External, non-commercial research only.** The [official repository](https://github.com/davebulaval/QFrBLiMP) and [dataset card](https://huggingface.co/datasets/graalul/qfrblimp) identify the source and [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) terms. Attribution goes to David Beauchemin, Pier-Luc Veilleux, Richard Khoury and Johanna-Pascale Roy. The [isolated script](research.py) pins the official 529-row test split, samples two cases per selected phenomenon with unanimous agreement of all 12 annotators and label, and permutes the options. Only ids, labels and measurements are stored here. No examples, responses or derived training data are distributed. Raw input stays in the ignored local workspace. The teacher never reads this dataset. Human annotations cover choice alone. This small intentionally easier slice excludes non-consensus cases and many phenomena.
2. **Independent original items.** [24 contrasts](pairs.txt) target early textbook skills and later Canada-oriented reading. These are synthetic and have no official TCF calibration or independent human certification. A single written French contrast per item, five licensed alternatives, including two broader regional controls. One fixed random ordering and its mirror. One user message per trial, no history, demos or tools. This evaluates the underlying model. The four-arm app study and rolling dialogues evaluate the teacher separately.
3. **Teacher feedback.** See the [adaptation study](../adaptation/REPORT.md) and [stability results](REPORT.md). Grammar, explanation and procedure are different outcomes. No combined leaderboard.

## Findings

The human-reference forced choice gave **19/20**. The miss was row 377 (zero-based), phenomenon 3, restrictive negation. This result concerns choices only. The prompt also requested a reason and full repair but the research adapter discarded those fields without grading or storing them. Elapsed 79.573 s, median 3.846 s, p95 5.114 s, input/output tokens 1,725/1,251.

Original contrasts yielded **28/48** correct first labels, **21/48** valid reasons, **33/48** appropriate repairs or preservation, and **14/48** jointly correct. Each order had 14/24 correct labels, yet the chosen meaning changed on 6/24 pairs (1, 4, 13, 14, 15, 20). Elapsed 154.073 s, median 3.035 s, p95 4.433 s, 3,984/2,453 tokens. These 48 observations contain only 24 distinct items. First-label scoring is intentionally strict when later prose contradicts the label. R and M in [marks](pair_marks.txt) are reason and complete modification, separately judged on the two runs. M requires a full correct form, allowing punctuation differences, or preservation of both valid forms. The reviewer was the implementing assistant, separate from Qwen, with access to the references. No human graded model explanations.

|Contrast|Trials|Choice|Reason|Repair or preserve|All|
|---|---:|---:|---:|---:|---:|
|Conjugation and subject agreement|8|6|2|6|2|
|Gender and number|4|0|2|3|0|
|Articles, partitives and determiners|6|2|2|4|1|
|Negation, including restriction|6|2|2|3|2|
|Adjective agreement|4|2|3|3|1|
|Prepositions and pronouns|6|3|3|3|3|
|Infinitive and past participle|6|5|2|3|0|
|Sense and syntax|4|4|4|4|4|
|Regional usage|4|4|1|4|1|

### Concrete failure types

- **Right choice, invented trigger.** Item 1 selected Tu choisis but called the subject first person. Tu is second person. Item 19 confused the infinitive réserver with the participle réservé and invoked subject agreement with avoir here.
- **False permission.** All ten trials where both options fit were accepted, so overcorrection on those controls was 0/10. Yet the model answered BOTH on 20/38 trials requiring one choice. In item 16 it defended a direct object for the person with téléphoner. Standard written usage takes an indirect object. Do not infer teaching competence from low overcorrection alone.
- **Internal contradiction.** For item 5 it chose both, then explained that erreur is feminine and rejected the masculine form. A verdict and its reason require separate checks.
- **Regional explanation.** In 23, one response confused the different noun genders with an independent regional choice of ce/cette. In 24 it wrongly restricted the morning sense of déjeuner. See [Usito on weekend](https://usito.usherbrooke.ca/lexies/mots/weekend) and [déjeuner](https://examen-francais-quebec.usito.usherbrooke.ca/lexies/mots/d%C3%A9jeuner). Preserve both regional expressions and identify the learner's intended locale.

The two forced-choice and open-choice results differ in sampling, item difficulty, language variety and instructions. Their difference cannot estimate a causal effect of the BOTH option. No comparison against a retrained model was performed. All inference was local and incurred zero provider fees. Energy was not measured.
