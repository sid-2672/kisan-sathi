# Codex development record

## 2026-08-26 — continuation audit and P0 journey polish

- Inspected the single-commit Vite/vanilla JavaScript prototype without replacing its architecture.
- Verified `npm test` (13 baseline tests), `npm run eval` (7/7 synthetic routing cases), and `npm run build` before changes.
- Kept citizen/service state deterministic in `orchestrator.js` and the PM-KISAN mock adapter.
- Made clarification chips actionable: payment and application lead to the implemented PM-KISAN workflow; loan and crop selections use the existing safe handoff; “something else” returns focus to the question field.
- Replaced the grievance-only toast path with an explicit, honest human-support handoff state. It explains that no grievance is submitted by the prototype.
- Persisted the selected synthetic persona when browser storage is available.
- Added regression tests proving prompt-like input cannot alter the deterministic payment status and that ambiguous/unsupported requests clarify rather than invent an outcome.
- Added mobile-safe dialog scrolling so the detailed PM-KISAN journey remains reachable on short viewports.

This log records only work verified in this continuation session. All citizen and service information remains synthetic.

## 2026-08-26 — voice and multilingual continuation

- Discovered DEEPGRAM_API_KEY and SARVAM_AI_API_KEY by variable name only; no values were printed or used in tests.
- Added .env protection, same-origin provider boundaries, local English/Hindi/Hinglish/Kannada copy, accessible recording states, and a user-controlled listen action.
- Sarvam is disabled by default and no live Deepgram or Sarvam calls were made in this session.
