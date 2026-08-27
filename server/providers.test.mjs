import test from 'node:test';
import assert from 'node:assert/strict';
import { DeepgramProvider, SarvamProvider } from './providers.mjs';

test('Deepgram provider keeps transcription parsing behind its server boundary', async () => {
  let request;
  const provider = new DeepgramProvider('test-key', {
    fetchImpl: async (url, init) => {
      request = { url, init };
      return new Response(JSON.stringify({ results: { channels: [{ alternatives: [{ transcript: 'mera paisa nahi aaya' }] }] } }));
    }
  });
  assert.equal(await provider.transcribe(Buffer.from('audio'), 'audio/webm', 'hinglish'), 'mera paisa nahi aaya');
  assert.match(request.url, /api\.deepgram\.com/);
  assert.equal(request.init.headers.Authorization, 'Token test-key');
});
test('Sarvam is disabled by default and makes no request', async () => {
  const provider = new SarvamProvider('test-key', { fetchImpl: async () => { throw new Error('must not call'); } });
  await assert.rejects(() => provider.speak('hello', 'hi'), /sarvam-disabled/);
});
