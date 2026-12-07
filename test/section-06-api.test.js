import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isPrime, nextPrime, primeTeeth } from '../sections/06-back-end-apis/prime.js';
import { createApp } from '../sections/06-back-end-apis/app.js';
import { echoFrame } from '../sections/06-back-end-apis/chat-handshake.js';

const root = resolve('.');
const data = JSON.parse(await readFile(join(root, 'site/data/workshop.json'), 'utf8'));
let clock = Date.UTC(2025, 0, 1);
async function startApp(input = data) {
  const server = createServer(createApp({ data: input, secret: 'test-secret', now: () => clock }));
  await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base, close: () => new Promise((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose())) };
}
async function withApp(fn, input = data) { const app = await startApp(input); try { await fn(app); } finally { await app.close(); } }
async function jsonFetch(base, path, init) { const response = await fetch(base + path, init); return { response, body: response.status === 204 ? null : await response.json() }; }
async function login(base, role) { return jsonFetch(base, '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role }) }); }
const auth = token => ({ authorization: `Bearer ${token}` });

test('isPrime rejects zero as composite', () => assert.equal(isPrime(0), false));
test('isPrime rejects one as composite', () => assert.equal(isPrime(1), false));
test('isPrime accepts two', () => assert.equal(isPrime(2), true));
test('isPrime accepts odd prime', () => assert.equal(isPrime(97), true));
test('isPrime rejects even composite', () => assert.equal(isPrime(100), false));
test('isPrime handles a large prime', () => assert.equal(isPrime(104729), true));
test('isPrime rejects negative input', () => assert.throws(() => isPrime(-1), RangeError));
test('isPrime rejects fractional input', () => assert.throws(() => isPrime(2.5), TypeError));
test('nextPrime finds the following prime', () => assert.equal(nextPrime(10), 11));
test('nextPrime moves past a prime', () => assert.equal(nextPrime(11), 13));
test('nextPrime accepts zero', () => assert.equal(nextPrime(0), 2));
test('nextPrime rejects negative input', () => assert.throws(() => nextPrime(-1), RangeError));
test('nextPrime rejects non-integers', () => assert.throws(() => nextPrime(1.2), TypeError));
test('primeTeeth finds first suitable count', () => assert.equal(primeTeeth(8), 11));
test('primeTeeth preserves prime minimum', () => assert.equal(primeTeeth(13), 13));
test('primeTeeth handles minimum zero', () => assert.equal(primeTeeth(0), 2));
test('primeTeeth rejects negative minimum', () => assert.throws(() => primeTeeth(-3), RangeError));
test('primeTeeth rejects decimal minimum', () => assert.throws(() => primeTeeth(3.2), TypeError));

test('health returns ok and security headers', () => withApp(async ({ base }) => { const { response, body } = await jsonFetch(base, '/api/health'); assert.equal(response.status, 200); assert.deepEqual(body, { ok: true }); assert.equal(response.headers.get('x-content-type-options'), 'nosniff'); assert.equal(response.headers.get('cache-control'), 'no-store'); }));
test('materials returns whole inventory', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials'); assert.deepEqual(body, data.materials); }));
test('materials filters low stock', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials?status=low'); assert.ok(body.every(item => item.status === 'low')); assert.equal(body.length, 3); }));
test('materials filters in stock', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials?status=in%20stock'); assert.equal(body.length, 3); }));
test('materials filters out stock', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials?status=out'); assert.equal(body.length, 2); }));
test('materials rejects unknown status', () => withApp(async ({ base }) => { const { response } = await jsonFetch(base, '/api/materials?status=missing'); assert.equal(response.status, 400); }));
test('material lookup returns one item', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials/Oak%20strip'); assert.equal(body.name, 'Oak strip'); }));
test('material lookup is case insensitive', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials/oak%20strip'); assert.equal(body.name, 'Oak strip'); }));
test('unknown material returns 404', () => withApp(async ({ base }) => { const { response } = await jsonFetch(base, '/api/materials/nope'); assert.equal(response.status, 404); }));
test('tools route returns source data', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/tools'); assert.deepEqual(body, data.tools); }));
test('jobs route returns source data', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/jobs'); assert.deepEqual(body, data.jobs); }));
test('date route accepts ISO input', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/date/2024-01-01T00%3A00%3A00Z'); assert.equal(body.unix, Date.UTC(2024, 0, 1)); assert.equal(body.utc, 'Mon, 01 Jan 2024 00:00:00 GMT'); }));
test('date route accepts milliseconds', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/date/0'); assert.equal(body.unix, 0); }));
test('date route rejects invalid input', () => withApp(async ({ base }) => { const { response, body } = await jsonFetch(base, '/api/date/nonsense'); assert.equal(response.status, 400); assert.equal(body.error, 'Invalid Date'); }));
test('date route empty input uses injected clock', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/date/'); assert.equal(body.unix, clock); }));
test('known crew profile is HTML with CSP', () => withApp(async ({ base }) => { const response = await fetch(base + '/crew/crew-lead'); const text = await response.text(); assert.equal(response.status, 200); assert.match(response.headers.get('content-security-policy'), /default-src 'none'/); assert.match(text, /<h1>Crew lead<\/h1>/); }));
test('unknown crew profile returns 404', () => withApp(async ({ base }) => { const response = await fetch(base + '/crew/stranger'); assert.equal(response.status, 404); }));
test('inherited object keys are not crew profiles', () => withApp(async ({ base }) => { for (const key of ['__proto__', 'toString', 'constructor']) assert.equal((await fetch(`${base}/crew/${key}`)).status, 404, key); }));
test('crew profile page forbids framing', () => withApp(async ({ base }) => { const response = await fetch(base + '/crew/crew-lead'); assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/); }));
test('a JSON look-alike media type is refused', () => withApp(async ({ base }) => { const response = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/jsonp' }, body: '{}' }); assert.equal(response.status, 415); }));
test('an oversized body is refused with 413', () => withApp(async ({ base }) => { const response = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: 'x'.repeat(5000) }) }); assert.equal(response.status, 413); }));
test('custom hostile profile content is escaped', () => withApp(async ({ base }) => { const custom = structuredClone(data); custom.profiles = { 'crew-lead': { title: '<script>bad</script>', description: 'A & B "quoted"' } }; const response = await fetch(base + '/crew/crew-lead'); const text = await response.text(); assert.equal(response.status, 200); assert.doesNotMatch(text, /<script>/); assert.match(text, /&lt;script&gt;/); assert.match(text, /A &amp; B &quot;quoted&quot;/); }, (() => { const custom = structuredClone(data); custom.profiles = { 'crew-lead': { title: '<script>bad</script>', description: 'A & B "quoted"' } }; return custom; })()));
test('login accepts reader role', () => withApp(async ({ base }) => { const { response, body } = await login(base, 'reader'); assert.equal(response.status, 200); assert.ok(body.token); }));
test('login rejects unknown role', () => withApp(async ({ base }) => { const { response, body } = await login(base, 'guest'); assert.equal(response.status, 422); assert.ok(body.problems.length); }));
test('lend rejects missing token', () => withApp(async ({ base }) => { const { response } = await jsonFetch(base, '/api/lend'); assert.equal(response.status, 401); }));
test('reader cannot lend a tool', () => withApp(async ({ base }) => { const { body } = await login(base, 'reader'); const { response } = await jsonFetch(base, '/api/lend', { method: 'POST', headers: { ...auth(body.token), 'content-type': 'application/json' }, body: JSON.stringify({ tool: 'Saw', borrower: 'bench worker' }) }); assert.equal(response.status, 403); }));
test('editor can lend a known tool', () => withApp(async ({ base }) => { const { body } = await login(base, 'editor'); const result = await jsonFetch(base, '/api/lend', { method: 'POST', headers: { ...auth(body.token), 'content-type': 'application/json' }, body: JSON.stringify({ tool: 'Saw', borrower: 'bench worker' }) }); assert.equal(result.response.status, 201); assert.equal(result.body.tool, 'Saw'); }));
test('duplicate lending returns conflict', () => withApp(async ({ base }) => { const { body } = await login(base, 'editor'); const options = { method: 'POST', headers: { ...auth(body.token), 'content-type': 'application/json' }, body: JSON.stringify({ tool: 'Saw', borrower: 'bench worker' }) }; await fetch(base + '/api/lend', options); const response = await fetch(base + '/api/lend', options); assert.equal(response.status, 409); }));
test('unknown tool fails validation', () => withApp(async ({ base }) => { const { body } = await login(base, 'editor'); const { response, body: result } = await jsonFetch(base, '/api/lend', { method: 'POST', headers: { ...auth(body.token), 'content-type': 'application/json' }, body: JSON.stringify({ tool: 'Rocket', borrower: 'crew lead' }) }); assert.equal(response.status, 422); assert.ok(result.problems.some(problem => problem.includes('tool'))); }));
test('invalid borrower fails validation', () => withApp(async ({ base }) => { const { body } = await login(base, 'editor'); const { response } = await jsonFetch(base, '/api/lend', { method: 'POST', headers: { ...auth(body.token), 'content-type': 'application/json' }, body: JSON.stringify({ tool: 'Saw', borrower: '<script>' }) }); assert.equal(response.status, 422); }));
test('loan list requires token and returns loans', () => withApp(async ({ base }) => { const { body } = await login(base, 'reader'); const result = await jsonFetch(base, '/api/lend', { headers: auth(body.token) }); assert.equal(result.response.status, 200); assert.deepEqual(result.body, []); }));
test('owner can delete an existing loan', () => withApp(async ({ base }) => { const { body } = await login(base, 'owner'); const headers = { ...auth(body.token), 'content-type': 'application/json' }; await fetch(base + '/api/lend', { method: 'POST', headers, body: JSON.stringify({ tool: 'Saw', borrower: 'crew lead' }) }); const response = await fetch(base + '/api/lend/Saw', { method: 'DELETE', headers: auth(body.token) }); assert.equal(response.status, 204); }));
test('editor cannot delete a loan', () => withApp(async ({ base }) => { const { body } = await login(base, 'editor'); const response = await fetch(base + '/api/lend/Saw', { method: 'DELETE', headers: auth(body.token) }); assert.equal(response.status, 403); }));
test('owner deleting absent loan gets 404', () => withApp(async ({ base }) => { const { body } = await login(base, 'owner'); const response = await fetch(base + '/api/lend/Saw', { method: 'DELETE', headers: auth(body.token) }); assert.equal(response.status, 404); }));
test('expired token is rejected', () => withApp(async ({ base }) => { const { body } = await login(base, 'owner'); clock += 3600_000; const response = await fetch(base + '/api/lend', { headers: auth(body.token) }); assert.equal(response.status, 401); clock = Date.UTC(2025, 0, 1); }));
test('JSON endpoint rejects non-JSON content type', () => withApp(async ({ base }) => { const response = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' }); assert.equal(response.status, 415); }));
test('JSON endpoint rejects bodies over two KB', () => withApp(async ({ base }) => { const response = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: 'reader', padding: 'x'.repeat(2100) }) }); assert.equal(response.status, 413); }));
test('unsupported health method returns Allow header', () => withApp(async ({ base }) => { const response = await fetch(base + '/api/health', { method: 'POST' }); assert.equal(response.status, 405); assert.equal(response.headers.get('allow'), 'GET'); }));
test('chat handshake frame round trips text', () => { const result = echoFrame('hello crew'); assert.equal(result.text, 'hello crew'); assert.equal(result.accept, 's3pPLMBiTxaQ9kYGzzhZRbK+xOo='); });
test('API materials are the shared data file', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/materials'); assert.deepEqual(body, JSON.parse(await readFile(join(root, 'site/data/workshop.json'))).materials); }));
test('API tool names match section one tool card names', () => withApp(async ({ base }) => { const { body } = await jsonFetch(base, '/api/tools'); assert.deepEqual(body.map(tool => tool.name), data.tools.map(tool => tool.name)); }));
test('documentation generator output is deterministic and token free', async () => { const dir = await mkdtemp(join(tmpdir(), 'section-6-')); try { const output = join(dir, 'index.html'); const { spawnSync } = await import('node:child_process'); const run = spawnSync(process.execPath, ['sections/06-back-end-apis/build-docs.js', output], { encoding: 'utf8' }); assert.equal(run.status, 0, run.stderr); const generated = await readFile(output, 'utf8'); const committed = await readFile(join(root, 'site/06-back-end-apis/api-reference/index.html'), 'utf8'); assert.equal(generated, committed); assert.doesNotMatch(generated, /eyJ/); } finally { await rm(dir, { recursive: true, force: true }); } });
