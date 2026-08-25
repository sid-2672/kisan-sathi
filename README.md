# Kisan Sathi

Kisan Sathi is an independent, browser-based prototype of a citizen-service orchestration layer for Indian farmers. It is **not an official government product**.

The farmer says what is wrong in natural language; Kisan Sathi identifies the likely service, runs a deterministic workflow, and explains the status and next action plainly. PM-KISAN is the fully implemented synthetic journey.

## Run

```bash
npm install
npm run dev
npm test
npm run build
```

## 90-second demo

1. Type: “Mera PM-KISAN ka paisa nahi aaya.”
2. See PM-KISAN identified and the payment status explained.
3. Read: what happened, why, whether action is needed, and what happens next.
4. Toggle **Simulate PM-KISAN outage**. Repeat the request to see the cached, graceful fallback.
5. Open **Benefits** to see profile-based, non-guaranteed suggestions.

## Safety and honesty

- All farmer profiles, application IDs, statuses, payment state, and policy data are synthetic.
- No government system, Aadhaar, PAN, OTP, bank account, or personal citizen data is accessed.
- Intent detection routes the request; it cannot invent application state or service facts.
- PM-KISAN is the only deep service journey. Other service directions intentionally stop at a safe handoff.

## Codex development record

Codex was used to establish the product architecture, implement the deterministic workflow engine and responsive citizen UI, add test coverage, perform production build verification, and write the delivery documentation.

See [ARCHITECTURE.md](ARCHITECTURE.md), [DEMO.md](DEMO.md), [SECURITY.md](SECURITY.md), and [AI_EVALUATION.md](AI_EVALUATION.md).
