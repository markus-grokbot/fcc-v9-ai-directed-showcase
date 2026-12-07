import { EventEmitter } from 'node:events';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const output = resolve(process.argv[2] || resolve(root, 'site/06-back-end-apis/api-reference/index.html'));
const data = JSON.parse(await readFile(resolve(root, 'site/data/workshop.json'), 'utf8'));
const handler = createApp({ data, secret: 'section-6-documentation-secret', now: () => Date.UTC(2025, 0, 1) });

async function call(method, path, body, token) {
  const req = new EventEmitter();
  req.method = method; req.url = path; req.headers = {};
  if (body !== undefined) req.headers['content-type'] = 'application/json';
  if (token) req.headers.authorization = `Bearer ${token}`;
  const response = await new Promise((resolveResponse, reject) => {
    const res = {
      headers: {},
      setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
      writeHead(status, headers = {}) { this.statusCode = status; Object.assign(this.headers, Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]))); },
      end(value = '') { resolveResponse({ status: this.statusCode, headers: this.headers, text: String(value) }); }
    };
    Promise.resolve(handler(req, res)).catch(reject);
    queueMicrotask(() => { if (body !== undefined) req.emit('data', Buffer.from(JSON.stringify(body))); req.emit('end'); });
  });
  const parsed = response.headers['content-type']?.includes('json') && response.text ? JSON.parse(response.text) : response.text || null;
  return { status: response.status, body: parsed };
}

const sections = [];
for (const [method, path] of [
  ['GET', '/api/health'], ['GET', '/api/materials'], ['GET', '/api/materials?status=low'], ['GET', '/api/materials/Oak%20strip'],
  ['GET', '/api/tools'], ['GET', '/api/jobs'], ['GET', '/api/date/0'], ['GET', '/crew/crew-lead']
]) sections.push({ method, path, ...(await call(method, path)) });
const login = await call('POST', '/api/login', { role: 'owner' });
sections.push({ method: 'POST', path: '/api/login', status: login.status, body: { token: '<token>' } });
const token = login.body.token;
for (const [method, path, body] of [['POST', '/api/lend', { tool: 'Saw', borrower: 'bench worker' }], ['GET', '/api/lend'], ['DELETE', '/api/lend/Saw']]) {
  sections.push({ method, path, ...(await call(method, path, body, token)) });
}
const docs = sections.map(item => `<section><h2>${item.method} ${escapeText(item.path)}</h2><p>Status: ${item.status}</p><pre tabindex="0"><code>${escapeText(JSON.stringify(item.body, null, 2) ?? '')}</code></pre></section>`).join('\n');
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Section 6 API reference</title>
  <link rel="icon" href="data:,">
  <meta name="description" content="Recorded requests and responses from the section 6 workshop API, generated from the code and its test data.">
  <link rel="stylesheet" href="../../styles/tokens.css">
  <style>
    body { color: var(--color-text); background: var(--color-bg); font-family: var(--font-sans); font-size: var(--type-base); margin: var(--space-4); }
    a { color: var(--color-green); }
    main { max-width: 56rem; margin: 0 auto; }
    section { border-radius: var(--radius-md); padding: var(--space-3); margin-block: var(--space-3); border: 1px solid var(--color-line-strong); }
    pre { overflow-x: auto; padding: var(--space-2); background: var(--color-panel); }
  </style>
</head>
<body>
  <a href="#main">Skip to content</a>
  <header><p>Workshop showcase</p></header>
  <nav aria-label="Section navigation"><a href="../">Section 6 overview</a></nav>
  <main id="main" tabindex="-1">
    <h1>Back-end API reference</h1>
    ${docs}
  </main>
  <footer>Synthetic workshop example.</footer>
</body>
</html>
`;
await mkdir(dirname(output), { recursive: true });
await writeFile(output, html);
function escapeText(value) { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
