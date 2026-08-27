import test from 'node:test';
import assert from 'node:assert/strict';
import { demoFarmers, potentialBenefits, runWorkflow, validateCitizenResponse } from './orchestrator.js';
import { PMKisanAdapter } from './services/pmKisanAdapter.js';
import { t } from './i18n.js';

test('complete citizen journey: request to verified PM-KISAN response', () => {
  const response = runWorkflow('Mera PM-KISAN ka paisa nahi aaya.');
  assert.equal(response.routing.intent, 'PAYMENT_NOT_RECEIVED');
  assert.equal(response.routing.service, 'PM_KISAN');
  assert.equal(response.type, 'payment-status');
  assert.equal(response.status.issue, 'Bank verification is pending');
  assert.equal(response.status.citizenAction, 'Nothing needed from you');
  assert.equal(validateCitizenResponse(response), true);
});

test('PM-KISAN adapter gives a complete deterministic journey', () => {
  assert.equal(PMKisanAdapter.getPaymentStatus().payment, 'Pending');
  assert.equal(PMKisanAdapter.getApplicationStatus().stages.filter(([, state]) => state === 'complete').length, 3);
  assert.equal(PMKisanAdapter.getRequiredActions().owner, 'Bank / verification authority');
});

test('benefit logic suggests without asserting eligibility', () => {
  const results = potentialBenefits(demoFarmers.ramesh);
  assert.equal(results.length, 3);
  assert.equal(results[0].id, 'pmKisan');
  assert.equal(results[0].params.state, 'Maharashtra');
  assert.ok(results.every(result => t('en', `${result.id}Certainty`) !== 'Eligible'));
});
