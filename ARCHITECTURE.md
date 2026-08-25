# Architecture

```
Citizen UI
  → input normalisation + intent detection
  → service resolution
  → deterministic workflow engine
  → PM-KISAN mock adapter / cached synthetic state
  → validated citizen explanation
```

This is a deliberately small, modular browser prototype. The UI never derives payment status from language-model-like output. `orchestrator.js` holds the service boundary, synthetic profiles, PM-KISAN state, intent router, workflow runner, response validator, and benefit rules. A production implementation can replace the mock adapter only through an authorised integration, without changing the citizen interface.

## Resilience

The demo outage switch represents a degraded downstream adapter. The workflow still returns the most recently available synthetic state with an explicit timestamp and outage notice. It never shows a fabricated live result or raw system failure.

## Observability

`observability.js` records actual in-session workflow events only: requests, clarification/safe-handoff fallback, workflow failure, and cached response use. It also exposes an explicit health model for the static application, local intent router, and mock PM-KISAN adapter. These are engineering hooks, not a farmer-facing dashboard, and no invented latency, uptime, or production metric is displayed.

## Scope

Implemented deeply: PM-KISAN missed-payment journey. Present but intentionally shallow: KCC and crop support routing. This preserves one complete, testable citizen journey instead of simulating broad, unreliable coverage.
