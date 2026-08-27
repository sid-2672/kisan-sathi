import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

function loadEnv() { return readFile('.env', 'utf8').then(text => Object.fromEntries(text.split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => { const index = line.indexOf('='); return [line.slice(0, index), line.slice(index + 1)]; }))).catch(() => ({})); }
function mime(file) { return { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' }[extname(file)] || 'application/octet-stream'; }

const env = { ...await loadEnv(), ...process.env };

http.createServer(async (request, response) => {
  const path = normalize(new URL(request.url, 'http://local').pathname).replace(/^\/+/, '');
  const file = join('dist', path || 'index.html');
  const selected = (await stat(file).catch(() => null))?.isFile() ? file : join('dist', 'index.html');
  response.writeHead(200, { 'Content-Type': mime(selected), 'X-Content-Type-Options': 'nosniff' });
  response.end(await readFile(selected));
}).listen(Number(env.PORT || 4173), () => console.info('Kisan Sathi server ready'));
