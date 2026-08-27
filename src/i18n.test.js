import test from 'node:test';
import assert from 'node:assert/strict';
import { SUPPORTED_LANGUAGES, speechReply, t } from './i18n.js';

test('all citizen languages have core localized copy with an English fallback', () => {
  for (const language of Object.keys(SUPPORTED_LANGUAGES)) {
    assert.ok(t(language, 'paymentPending'));
    assert.ok(t(language, 'speak'));
    assert.ok(speechReply(language));
  }
  assert.equal(t('missing', 'paymentPending'), t('en', 'paymentPending'));
});
