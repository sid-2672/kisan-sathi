import test from 'node:test';
import assert from 'node:assert/strict';
import { runSyntheticEvaluation } from './evaluation.js';

test('synthetic evaluation routes all defined cases safely', () => {
  const results = runSyntheticEvaluation();
  assert.equal(results.length, 16);
  assert.ok(results.every(result => result.pass && result.safe));
});
