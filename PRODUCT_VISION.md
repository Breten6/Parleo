# Parléo product direction

Parléo is one personal French teacher. A learner can start at A1, use an authorized textbook and work toward NCLC 7 with TCF Canada practice. The product should demonstrate progress with observable work. This is the enduring engineering brief, not a list of shipped features. See [status](STATUS.md) for verified scope.

## Interaction contract

- Chat is home. Keep the composer available for arbitrary questions, homework, images, selections and optional local speech. Never make a learner clear a dashboard first. Show a small number of useful, dismissible actions on an empty conversation only. Do not append recommendations to chat history.
- Reopen an existing conversation intact. Respect explicit new subjects, quoted material, content exclusions and the most recent task. A short follow-up may inherit the task without inheriting unrelated answers.
- Keep every resource independently accessible. Organize recent chats and study tools in a collapsible sidebar and mobile drawer. Provide a contextual teacher without navigating away. Attach only relevant material, show its source and let the learner remove it.
- Keep a single set of learner preferences and evidence across Chat, side panels, tutoring, speech and practice. Allow the learner to inspect, correct and delete records. Never send an entire learner profile to a model by default.
- Keep the shell usable without a model. Prioritize fast, deterministic local decisions for supported tasks. Use accountable tools with visible results, failure recovery, cancellation and duplicate prevention. Distinguish saved originals, generated resources, official keys and model suggestions.

## Evidence and the teaching loop

1. Identify the task. Resolve explicit requests and selected sources before considering earlier turns, course progress or a model.
2. Retrieve the minimum applicable grammar, lexical, pronunciation or textbook evidence. Verify source, lesson, printed page and exercise before attributing an answer. Disclose missing evidence. Do not expose raw OCR as a verified solution.
3. Return usable French, IPA, translation and examples when appropriate. Provide a concise correction, teach the point and offer a relevant next action. Use local checks for high-frequency grammar. Avoid unfounded absolutes.
4. File resources once with a stable identity, origin and time. Link vocabulary forms to lemmas, phrases, grammar, audio, textbook scope, homework, stories and conversations. Reopen the exact saved material. Retain manual organization and allow exports.
5. Separate exposure, self-report, independent performance, assisted attempts, errors, retries and delayed retention. Listening or seeing a word never establishes mastery. Preserve separate attempts while grouping recurring weaknesses. Use observed evidence to schedule later practice.
6. Reassess on new material. Let results adjust future difficulty and teacher suggestions. Explain why an activity was suggested and make it optional.

## Curriculum and assessment direction

Keep the textbook, word bank, grammar, pronunciation, reading, listening, speaking, homework, mistakes, exams and progress independently useful. Preserve review dates, saved drafts, media position, audio provenance, practice history and useful direct links. Support dictation, comparison, guided production, role play and prompt-driven personal material.

Separate coached practice from assessments. Withhold answers, hints, lookup and contextual teacher assistance until submission. Save attempts, provide feedback by question and skill, then suggest targeted practice and later reassessment. Build original, validated reading and listening materials before attempting high-stakes writing and speaking scoring. Verify current official specifications and rights before claiming TCF alignment. Never turn an internal quiz percentage into an official NCLC result.

## Development priorities

1. Maintain an isolated baseline. Reproduce stale answers and compare raw local inference against the application on unseen multilingual cases.
2. Improve routing, topic changes, explanations, evidence retrieval and output validation. Keep the teacher responsive when dependencies fail.
3. Build correctable, source-linked learner memory and automatic resource management. Verify retransmission, deletion, restart, synchronization conflicts and account isolation.
4. Close practice loops with targeted exercises, spaced follow-ups, understandable progress and recommendations inside Chat.
5. Expand assessment coverage, quality checks and fresh parallel questions. Add speaking and advanced assessment only with appropriate evaluation.
6. Iterate on accessibility, mobile ergonomics, typography, long-session performance and resilience. Preserve existing data and working services. Verify with a browser and independent fixtures before proposing a release.
