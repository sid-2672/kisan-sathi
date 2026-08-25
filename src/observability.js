const counters = { requests: 0, workflowFailures: 0, aiFallbacks: 0, cacheHits: 0 };
const health = Object.freeze({
  applicationApi: 'not-applicable-static-demo',
  database: 'not-applicable-static-demo',
  intentRouter: 'available-local',
  pmKisanAdapter: 'available-mock'
});

export function observeWorkflow({ type, cached = false } = {}) {
  counters.requests += 1;
  if (type === 'clarify' || type === 'safe-handoff') counters.aiFallbacks += 1;
  if (type === 'safe-handoff') counters.workflowFailures += 1;
  if (cached) counters.cacheHits += 1;
}

export function getDemoTelemetry() {
  return { label: 'In-session synthetic demonstration telemetry', counters: { ...counters }, health };
}
