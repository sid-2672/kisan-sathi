# Security and privacy

This prototype uses no external services, credentials, tracking, or real personal data.

- Input is normalized and classified only by a small deterministic rule set.
- Input is type-checked, control characters are removed, and input is length-bounded.
- A local, in-memory request limiter is available to the citizen interaction layer; it is not represented as a production security control.
- Audit events capture only routing metadata (intent, service, confidence)—never message text or identifiers.
- Unknown intent triggers clarification rather than speculative status lookup.
- Payment state comes only from the synthetic service adapter.
- The UI clearly distinguishes cached data during simulated service degradation.
- There are no secrets, authenticators, uploaded documents, real identifiers, or network requests.

Production requirements deliberately out of scope include authorised identity/consent flows, encrypted data storage, server-side rate limiting, abuse detection, audit retention, CSP/HSTS and other response headers, accessibility conformance review, and formal integration security assessment. A deployed version should set secure headers at its hosting/application boundary; this static prototype cannot truthfully set runtime server headers itself.
