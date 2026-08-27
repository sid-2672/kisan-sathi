import { GovernmentServices } from './services/serviceRegistry.js';
import { auditEvent, validateCitizenInput } from './security.js';
import { observeWorkflow } from './observability.js';
export { pmKisanStatus } from './services/pmKisanAdapter.js';
export { pmfbyStatus } from './services/pmfbyAdapter.js';

const NORMALIZED_PAYMENT_PATTERNS = [
  /pm\s*-?\s*kisan/, /paisa|paise|payment|money|pament|paymnt/, /नहीं आए|पैसे|भुगतान/, /ಹಣ|ಪಾವತಿ|ಬಂದಿಲ್ಲ|ಬರಲಿಲ್ಲ|ಸಿಕ್ಕಿಲ್ಲ/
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
  const language = /[\u0C80-\u0CFF]/.test(input) ? 'kn' : /[\u0900-\u097F]/.test(input) ? 'hi' : 'hinglish';
  if (paymentSignals >= 1) return { intent: 'PAYMENT_NOT_RECEIVED', service: 'PM_KISAN', confidence: text.includes('pm') || /paisa|paise|payment|पैसे|भुगतान|ಹಣ|ಪಾವತಿ|ಬಂದಿಲ್ಲ|ಬರಲಿಲ್ಲ|ಸಿಕ್ಕಿಲ್ಲ/.test(text) ? 0.96 : 0.72, language };
  if (/scheme|benefit|योजना|kaunsi|ಯೋಜನೆ|ಸೌಲಭ್ಯ|ಲಾಭ/.test(text)) return { intent: 'BENEFIT_DISCOVERY', service: 'SCHEMES', confidence: 0.82, language };
  if (/loan|credit|कर्ज|ಸಾಲ/.test(text)) return { intent: 'CREDIT_SUPPORT', service: 'KCC', confidence: 0.88, language };
  if (/keede|pest|कीड़े|crop|फसल|ಬೆಳೆ|ಕೀಟ|ರೋಗ/.test(text)) return { intent: 'CROP_HELP', service: 'CROP_ADVISORY', confidence: 0.8, language };
  if (/application|status|आवेदन|अर्जी|ಅರ್ಜಿ|ಸ್ಥಿತಿ/.test(text)) return { intent: 'APPLICATION_STATUS', service: 'APPLICATIONS', confidence: 0.78, language };
  return { intent: 'UNKNOWN', service: null, confidence: 0.2, language: 'unknown' };
}

export function runWorkflow(input, { degraded = false } = {}) {
  const validation = validateCitizenInput(input);
  if (!validation.valid) { const result = { type: 'clarify', routing: { intent: 'UNKNOWN', confidence: 0 }, choices: ['Payment', 'Application', 'Loan', 'Crop issue', 'Something else'] }; observeWorkflow(result); return result; }
  const routing = detectIntent(validation.safe);
  auditEvent('intent-routed', { intent: routing.intent, service: routing.service, confidence: routing.confidence });
  if (routing.confidence < MIN_INTENT_CONFIDENCE) { const result = { type: 'clarify', routing, choices: ['Payment', 'Application', 'Loan', 'Crop issue', 'Something else'] }; observeWorkflow(result); return result; }
  if (routing.intent === 'PAYMENT_NOT_RECEIVED') {
    const candidate = { type: 'payment-status', routing, status: GovernmentServices.PM_KISAN.getResolvedStatus(), degraded, cached: degraded };
    const result = validateCitizenResponse(candidate) ? candidate : { type: 'safe-handoff', routing, message: 'I do not have verified information for this right now. Let’s connect you with a human support option.' };
    observeWorkflow(result);
    return result;
  }
  if (routing.intent === 'CROP_HELP') {
    const candidate = { type: 'crop-insurance-status', routing, status: GovernmentServices.CROP_INSURANCE.getResolvedStatus(), degraded, cached: degraded };
    const result = validateCitizenResponse(candidate) ? candidate : { type: 'safe-handoff', routing, message: 'I do not have verified information for this right now. Let’s connect you with a human support option.' };
    observeWorkflow(result);
    return result;
  }
  const result = { type: 'handoff', routing, message: 'I can guide you to the right next step. This service journey is being demonstrated with PM-KISAN and PMFBY today.' };
  observeWorkflow(result);
  return result;
}

export function validateCitizenResponse(workflow) {
  if (workflow.type === 'payment-status') {
    const { status } = workflow;
    return Boolean(status.issue && status.citizenAction && status.owner && status.next && status.source === 'Synthetic demonstration service data' && status.stages.length === 5);
  }
  if (workflow.type === 'crop-insurance-status') {
    const { status } = workflow;
    return Boolean(status.issue && status.citizenAction && status.owner && status.next && status.source === 'Synthetic demonstration service data' && status.stages.length === 5);
  }
  return true;
}

// A citizen files a claim only through the pictogram wizard (a deliberate,
// structured button flow) — never by free text — so no amount of prompt-like
// input can trigger or alter a claim. See src/security.js / validateCitizenInput,
// which every free-text path still runs through before it ever reaches routing.
export function fileCropClaim(details) {
  auditEvent('crop-claim-filed', { damageType: details.damageType });
  return GovernmentServices.CROP_INSURANCE.fileCropClaim(details);
}

export function calculatePremium(details) {
  return GovernmentServices.CROP_INSURANCE.calculatePremium(details);
}

// Real Government of India schemes (PM-KISAN, PMFBY, KCC — see pmkisan.gov.in, pmfby.gov.in,
// NABARD/RBI). Only the citizen-facing copy lives in i18n.js; this layer supplies just the scheme
// id and the profile fields it relies on, so nothing here can invent eligibility.
export function potentialBenefits(farmer) {
  return [
    { id: 'pmKisan', params: { state: farmer.location.split(', ')[1] } },
    { id: 'pmfby', params: { crops: farmer.crops } },
    { id: 'kcc', params: {} }
  ];
}
