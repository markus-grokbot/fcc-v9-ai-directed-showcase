import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadJson } from '../site/02-javascript/load-json.js';

const root = new URL('..', import.meta.url).pathname;
const page = slug => readFile(join(root, 'site/02-javascript', slug, 'index.html'), 'utf8');

test('loadJson returns parsed data', async () => {
  assert.deepEqual(await loadJson(async () => ({ ok: true, json: async () => ({ a: 1 }) }), 'x'), { a: 1 });
});

test('loadJson explains a network failure in plain words', async () => {
  await assert.rejects(loadJson(async () => { throw new TypeError('Failed to fetch') }, 'x', 'the stock list'), /Could not load the stock list\. Check your connection and reload the page\./);
});

test('loadJson names the status and never leaks the raw error text', async () => {
  await assert.rejects(loadJson(async () => ({ ok: false, status: 503 }), 'x'), /503.*Reload the page/);
  await assert.rejects(loadJson(async () => { throw new Error('ECONNRESET secret-host') }, 'x'), error => !/ECONNRESET|secret-host/.test(error.message));
});

test('loadJson reports unreadable JSON', async () => {
  await assert.rejects(loadJson(async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token <') } }), 'x'), /could not be read/);
});

test('pages that load the workshop data show a load error in an alert region', async () => {
  for (const slug of ['ledger', 'timer-pads', 'tool-vote']) {
    const html = await page(slug);
    assert.match(html, /<p id="load-error" role="alert"><\/p>/, slug);
    assert.match(await readFile(join(root, 'site/02-javascript', slug, 'main.js'), 'utf8'), /loadJson\(/, slug);
  }
  assert.match(await page('forecast'), /<p id="error" role="alert"><\/p>/);
});

test('live regions and table captions on section 2 pages', async () => {
  assert.match(await page('tool-vote'), /<ul id="results" aria-live="polite"/);
  assert.match(await page('timer-pads'), /<ul id="log" aria-live="polite"/);
  assert.match(await page('timer-pads'), /<caption>/);
  assert.match(await readFile(join(root, 'site/02-javascript/job-notes/main.js'), 'utf8'), /setTimeout\(render, 400\)/);
});
