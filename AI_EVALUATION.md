# Intent evaluation

Run `npm run eval` to evaluate the deterministic synthetic suite. It prints each input, resulting intent, service, language, confidence, and safe-workflow result.

The suite covers common Hinglish spelling, English, Hindi, a PM-KISAN payment question, and an unrelated request. It checks intent routing, language handling, service resolution, confidence, clarification fallback, and whether the workflow has a validated response.

No benchmark accuracy percentage is claimed in this document. The command output is the authoritative, repeatable result for the current suite.
