import { GovernmentServices } from './services/serviceRegistry.js';
import { auditEvent, validateCitizenInput } from './security.js';
import { observeWorkflow } from './observability.js';
export { pmKisanStatus } from './services/pmKisanAdapter.js';

const NORMALIZED_PAYMENT_PATTERNS = [
  /pm\s*-?\s*kisan/, /paisa|paise|payment|money|pament|paymnt/, /नहीं आए|पैसे|भुगतान/
];
export const MIN_INTENT_CONFIDENCE = 0.7;

export const demoFarmers = {
  ramesh: { id: 'demo-ramesh-patil', name: 'Ramesh Patil', initials: 'RP', location: 'Nashik, Maharashtra', land: '3.2 acres', crops: 'Soybean · Onion', language: 'hinglish', service: 'PM-KISAN' },
  kavita: { id: 'demo-kavita-devi', name: 'Kavita Devi', initials: 'KD', location: 'Sehore, Madhya Pradesh', land: '1.8 acres', crops: 'Wheat · Chickpea', language: 'hindi', service: 'PM-KISAN' }
};

export function normalizeInput(text = '') { return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim(); }

export function detectIntent(input) {
  const text = normalizeInput(input);
  const paymentSignals = NORMALIZED_PAYMENT_PATTERNS.filter(pattern => pattern.test(text)).length;
  if (paymentSignals >= 1) return { intent: 'PAYMENT_NOT_RECEIVED', service: 'PM_KISAN', confidence: text.includes('pm') || /paisa|paise|payment|पैसे|भुगतान/.test(text) ? 0.96 : 0.72, language: /[\u0900-\u097F]/.test(input) ? 'hindi' : 'hinglish' };
  if (/scheme|benefit|योजना|kaunsi/.test(text)) return { intent: 'BENEFIT_DISCOVERY', service: 'SCHEMES', confidence: 0.82, language: 'hinglish' };
  if (/loan|credit|कर्ज/.test(text)) return { intent: 'CREDIT_SUPPORT', service: 'KCC', confidence: 0.88, language: 'hinglish' };
  if (/keede|pest|कीड़े|crop|फसल/.test(text)) return { intent: 'CROP_HELP', service: 'CROP_ADVISORY', confidence: 0.8, language: 'hinglish' };
  return { intent: 'UNKNOWN', service: null, confidence: 0.2, language: 'unknown' };
}

export function runWorkflow(input, { degraded = false } = {}) {
  const validation = validateCitizenInput(input);
  if (!validation.valid) { const result = { type: 'clarify', routing: { intent: 'UNKNOWN', confidence: 0 }, choices: ['Payment', 'Application', 'Loan', 'Crop issue', 'Something else'] }; observeWorkflow(result); return result; }
  const routing = detectIntent(validation.safe);
  auditEvent('intent-routed', { intent: routing.intent, service: routing.service, confidence: routing.confidence });
  if (routing.confidence < MIN_INTENT_CONFIDENCE) { const result = { type: 'clarify', routing, choices: ['Payment', 'Application', 'Loan', 'Crop issue', 'Something else'] }; observeWorkflow(result); return result; }
  if (routing.intent !== 'PAYMENT_NOT_RECEIVED') { const result = { type: 'handoff', routing, message: 'I can guide you to the right next step. This service journey is being demonstrated with PM-KISAN today.' }; observeWorkflow(result); return result; }
  const candidate = { type: 'payment-status', routing, status: GovernmentServices.PM_KISAN.getResolvedStatus(), degraded, cached: degraded };
  const result = validateCitizenResponse(candidate) ? candidate : { type: 'safe-handoff', routing, message: 'I do not have verified information for this right now. Let’s connect you with a human support option.' };
  observeWorkflow(result);
  return result;
}

export function validateCitizenResponse(workflow) {
  if (workflow.type !== 'payment-status') return true;
  const { status } = workflow;
  return Boolean(status.issue && status.citizenAction && status.owner && status.next && status.source === 'Synthetic demonstration service data' && status.stages.length === 5);
}

export function potentialBenefits(farmer) {
  return [
    { name: 'PM-KISAN', tag: 'Highly relevant', detail: 'Income support for eligible landholding farmer families.', reason: `You have agricultural land in ${farmer.location.split(', ')[1]}.`, certainty: 'Potentially relevant' },
    { name: 'Crop Insurance', tag: 'Relevant', detail: 'Protection that may help manage crop-loss risk.', reason: `You grow ${farmer.crops}.`, certainty: 'Potentially relevant' },
    { name: 'Kisan Credit Card', tag: 'Explore', detail: 'Potential agricultural credit support.', reason: 'Your profile indicates active cultivation.', certainty: 'Explore with an authorised provider' }
  ];
}
