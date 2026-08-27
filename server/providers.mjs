const DEEPGRAM_BASE = 'https://api.deepgram.com/v1';
const SARVAM_BASE = 'https://api.sarvam.ai';

export class DeepgramProvider {
  constructor(apiKey, { fetchImpl = fetch } = {}) { this.apiKey = apiKey; this.fetch = fetchImpl; }
  enabled() { return Boolean(this.apiKey); }
  async transcribe(audio, contentType, language = 'hinglish') {
    if (!this.enabled()) throw new Error('voice-not-configured');
    const code = { en: 'en', hi: 'hi', hinglish: 'hi', kn: 'kn' }[language] || 'hi';
    const result = await this.fetch(`${DEEPGRAM_BASE}/listen?model=nova-3&smart_format=true&language=${code}`, { method: 'POST', headers: { Authorization: `Token ${this.apiKey}`, 'Content-Type': contentType }, body: audio });
    if (!result.ok) throw new Error('transcription-failed');
    const payload = await result.json();
    return payload.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim() || '';
  }
  async speak(text) {
    if (!this.enabled()) throw new Error('speech-not-configured');
    const result = await this.fetch(`${DEEPGRAM_BASE}/speak?model=aura-2-thalia-en&encoding=mp3`, { method: 'POST', headers: { Authorization: `Token ${this.apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!result.ok) throw new Error('speech-failed');
    return Buffer.from(await result.arrayBuffer());
  }
}

export class SarvamProvider {
  constructor(apiKey, { enabled = false, fetchImpl = fetch } = {}) { this.apiKey = apiKey; this.liveEnabled = enabled; this.fetch = fetchImpl; this.cache = new Map(); }
  enabled() { return Boolean(this.apiKey && this.liveEnabled); }
  key(operation, language, text) { return `${operation}:${language}:${text}`; }
  async speak(text, language) {
    if (!this.enabled()) throw new Error('sarvam-disabled');
    const key = this.key('speak', language, text); if (this.cache.has(key)) return this.cache.get(key);
    const languageCode = { hi: 'hi-IN', hinglish: 'hi-IN', kn: 'kn-IN' }[language];
    if (!languageCode) throw new Error('unsupported-language');
    const result = await this.fetch(`${SARVAM_BASE}/text-to-speech`, { method: 'POST', headers: { 'api-subscription-key': this.apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'bulbul:v3', text, speaker: 'shubh', language_code: languageCode, output_audio_codec: 'mp3' }) });
    if (!result.ok) throw new Error('sarvam-speech-failed');
    const payload = await result.json(); const audio = Buffer.from((payload.audios || []).join(''), 'base64');
    if (!audio.length) throw new Error('sarvam-speech-empty'); this.cache.set(key, audio); return audio;
  }
}
