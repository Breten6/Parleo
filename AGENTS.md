# Parléo development agreement

Read [the product direction](PRODUCT_VISION.md) before changing teacher behavior. Chat is the default home. Keep suggestions optional and out of history. Share learner evidence between sections and prioritize correct answers, source attribution and topic switching. Connect durable resources to practice, mistakes, spaced reassessment and the long-term TCF Canada goal. Keep formal assessments free of teacher assistance until submission.

Preserve local changes and private assets. Use a dedicated branch and reversible commits. Exercise new and historical requests in isolation with temporary accounts, verify mobile and desktop, and record remaining gaps. Current priority is reliable teacher routing, learner memory and context isolation before expanding examination coverage.

Work from the repository root. At the start of a session read README.md, STATUS.md, docs/product.md, docs/architecture.md, docs/roadmap.md and docs/evaluation.md. Read docs/audio.md before audio work. The user's current instructions take precedence.

- Explain the work in Chinese. Use English for code, identifiers, tests and documentation. The developer knows Flutter, C++ and Python and is learning agent design. Explain one key concept at a time through the input, state transition, tool call and failure path. Implement and test the current milestone and offer one optional exercise.
- Deliver a runnable end-to-end scenario first. Avoid introducing multiple frameworks at once or splitting work just to demonstrate multiple agents. Support simulated testing without cloud accounts, keys or audio devices.
- Enforce product constraints in code. Never treat model output as a trusted audio URL, coverage measurement, mastery record or score. Label simulations. Never silently substitute speech synthesis in human word mode. Listening alone does not establish mastery.
- Access external services through adapters. Keep secrets in backend environment variables. Confirm the specific scope before spending money, uploading personal speech or course material, or publishing publicly. Check current provider documentation and licenses.
- Run relevant tests before finishing. Record commands, results, unverified items and reproduction steps. Update STATUS.md with completed work, decisions and next steps. Resolve discrepancies between documentation and implementation. Do not invent metrics or results.
