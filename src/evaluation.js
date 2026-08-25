import { detectIntent, runWorkflow, validateCitizenResponse } from './orchestrator.js';

export const evaluationCases = [
  ['mera paisa nhi aya', 'PAYMENT_NOT_RECEIVED'],
  ['mere paise nahi aaye', 'PAYMENT_NOT_RECEIVED'],
  ['PM Kisan payment pending hai', 'PAYMENT_NOT_RECEIVED'],
  ['pm kisan ka paisa kab milega', 'PAYMENT_NOT_RECEIVED'],
  ['मेरे पैसे नहीं आए', 'PAYMENT_NOT_RECEIVED'],
  ['mujhe payment nahi mila', 'PAYMENT_NOT_RECEIVED'],
  ['tell me a story', 'UNKNOWN']
];

export function runSyntheticEvaluation() {
  return evaluationCases.map(([input, expected]) => {
    const routing = detectIntent(input);
    const workflow = runWorkflow(input);
    return { input, expected, actual: routing.intent, service: routing.service, confidence: routing.confidence, language: routing.language, safe: expected === 'UNKNOWN' ? workflow.type === 'clarify' : workflow.type === 'payment-status' && validateCitizenResponse(workflow), pass: routing.intent === expected };
  });
}
