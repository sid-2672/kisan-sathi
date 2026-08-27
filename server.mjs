import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { DeepgramProvider, SarvamProvider } from './server/providers.mjs';

function loadEnv() { return readFile('.env', 'utf8').then(text => Object.fromEntries(text.split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => { const index = line.indexOf('='); return [line.slice(0, index), line.slice(index + 1)]; }))).catch(() => ({})); }
function body(request, max = 10_000_000) { return new Promise((resolve, reject) => { const chunks = []; let size = 0; request.on('data', chunk => { size += chunk.length; if (size > max) { reject(new Error('request-too-large')); request.destroy(); } else chunks.push(chunk); }); request.on('end', () => resolve(Buffer.concat(chunks))); request.on('error', reject); }); }
function json(response, code, value) { response.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); response.end(JSON.stringify(value)); }
function mime(file) { return { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }[extname(file)] || 'application/octet-stream'; }

const env = { ...await loadEnv(), ...process.env };
const deepgram = new DeepgramProvider(env.DEEPGRAM_API_KEY);
const sarvam = new SarvamProvider(env.SARVAM_AI_API_KEY, { enabled: env.SARVAM_LIVE_ENABLED === 'true' });

http.createServer(async (request, response) => {
  const started = Date.now();
  try {
    if (request.method === 'POST' && request.url.startsWith('/api/voice/transcribe')) {
      const audio = await body(request); const language = new URL(request.url, 'http://local').searchParams.get('language') || 'hinglish';
      const transcript = await deepgram.transcribe(audio, request.headers['content-type'] || 'audio/webm', language);
      console.info(JSON.stringify({ event: 'voice-transcribe', provider: 'deepgram', success: Boolean(transcript), latencyMs: Date.now() - started }));
      return json(response, 200, { transcript });
    }
    if (request.method === 'POST' && request.url === '/api/voice/speak') {
      const { text, language = 'en' } = JSON.parse((await body(request, 20_000)).toString());
      if (typeof text !== 'string' || !text.trim() || text.length > 1000) return json(response, 400, { code: 'invalid-speech-request' });
      const provider = language === 'en' ? deepgram : sarvam;
      const audio = await provider.speak(text, language);
      console.info(JSON.stringify({ event: 'voice-speak', provider: language === 'en' ? 'deepgram' : 'sarvam', success: true, cache: false, latencyMs: Date.now() - started }));
      response.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }); return response.end(audio);
    }
    const path = normalize(new URL(request.url, 'http://local').pathname).replace(/^\/+/, ''); const file = join('dist', path || 'index.html');
    const selected = (await stat(file).catch(() => null))?.isFile() ? file : join('dist', 'index.html');
    response.writeHead(200, { 'Content-Type': mime(selected), 'X-Content-Type-Options': 'nosniff' }); response.end(await readFile(selected));
  } catch (error) {
    const code = error.message === 'request-too-large' ? 413 : 502;
    console.info(JSON.stringify({ event: 'voice-provider-failure', code: error.message, latencyMs: Date.now() - started })); json(response, code, { code: error.message === 'sarvam-disabled' ? 'speech-fallback' : 'voice-unavailable' });
  }
}).listen(Number(env.PORT || 4173), () => console.info('Kisan Sathi server ready'));
