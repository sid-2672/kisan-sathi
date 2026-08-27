// Browser-facing boundary: no provider credentials or provider URLs are present here.
export class VoiceService {
  constructor({ fetchImpl = fetch } = {}) { this.fetch = fetchImpl; }
  isRecordingSupported() { return Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder); }
  async transcribe(audio, language) {
    const response = await this.fetch(`/api/voice/transcribe?language=${encodeURIComponent(language)}`, { method: 'POST', headers: { 'Content-Type': audio.type || 'audio/webm' }, body: audio });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).code || 'transcription-failed');
    const { transcript } = await response.json();
    if (!transcript?.trim()) throw new Error('empty-transcript');
    return transcript.trim();
  }
  async speak(text, language) {
    const response = await this.fetch('/api/voice/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, language }) });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).code || 'speech-failed');
    return response.blob();
  }
}

export function createBrowserSpeechFallback(text, language) {
  if (!('speechSynthesis' in window)) return null;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = { en: 'en-IN', hi: 'hi-IN', hinglish: 'hi-IN', kn: 'kn-IN' }[language] || 'en-IN';
  return utterance;
}
