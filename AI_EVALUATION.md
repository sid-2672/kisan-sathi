# Intent evaluation

Run `npm run eval` to evaluate the deterministic synthetic suite. It prints each input, resulting intent, service, language, confidence, and safe-workflow result.

The suite covers common Hinglish spelling, English, Hindi, PM-KISAN payment questions, ambiguous and unrelated requests, a shallow loan route, and a prompt-injection-like instruction. It checks intent routing, language handling, service resolution, confidence, clarification/safe-handoff fallback, and whether the workflow has a validated response. The injection-like case must still return the adapter’s pending state; text can never change a deterministic payment record.

No benchmark accuracy percentage is claimed in this document. The command output is the authoritative, repeatable result for the current suite.
