import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderProgress, render404 } from '../scripts/build-site.js';
import { cycleProgress } from '../src/progress.js';

const root = new URL('..', import.meta.url).pathname;
const read = file => readFile(join(root, file), 'utf8');
const readJson = async file => JSON.parse(await read(file));

test('the start page shows the derived percentage, the checklist and the 30-second intro', async () => {
  const html = await read('site/index.html');
  const progress = await readJson('content/progress.json');
  const result = cycleProgress(progress);
  assert.match(html, new RegExp(`<p class="figure">${result.percent.toFixed(1)}%</p>`));
  assert.match(html, new RegExp(`<progress max="100" value="${result.percent.toFixed(1)}"`));
  assert.ok(html.includes(`${result.closed} of ${result.checklist} checklist items closed.`));
  for (const item of progress.improvements.filter(i => i.application === 1)) assert.ok(html.includes(item.title.replaceAll('"', '&quot;').replaceAll("'", '&#39;')) || html.includes(item.title), item.title);
  assert.match(html, /<dl class="quick">/);
  for (const label of ['What it is', 'How it is organised', 'Run it', 'Tests']) assert.ok(html.includes(`<dt>${label}</dt>`), label);
  assert.match(html, /href="https:\/\/github\.com\/markus-grokbot\/fcc-v9-ai-directed-showcase\/actions\/workflows\/pages\.yml"/);
});

test('the progress display is derived only: no number is stored in the strings or the progress rows', async () => {
  const progress = await readJson('content/progress.json');
  assert.equal(JSON.stringify(progress).includes('percent'), false);
  const en = await readJson('content/i18n/en.json');
  for (const [key, value] of Object.entries(en)) if (key.startsWith('site.progress')) assert.doesNotMatch(value, /\d+(\.\d)?%$/, key);
});

test('renderProgress changes with the rows: closing the pending item raises the figure', async () => {
  const progress = await readJson('content/progress.json');
  const strings = { en: await readJson('content/i18n/en.json') };
  const before = renderProgress(progress, strings);
  const closed = { ...progress, improvements: progress.improvements.map(i => ({ ...i, status: 'closed', closedOn: '2026-12-08', commit: 'abcdef1' })) };
  const after = renderProgress(closed, strings);
  assert.notEqual(before, after);
  assert.match(after, /<p class="figure">8\.3%<\/p>/);
  assert.equal(renderProgress(null, strings), '');
  const baseline = { ...progress, improvements: progress.improvements.map(i => ({ ...i, status: 'open', closedOn: null, commit: null })) };
  assert.match(renderProgress(baseline, strings), /<p class="figure">0\.0%<\/p>/);
});

test('section 5 shows the progress database, its rule and the same display', async () => {
  const html = await read('site/05-relational-databases/index.html');
  assert.match(html, /<h2>Progress-tracking database<\/h2>/);
  assert.match(html, /Progress is the sum of the shares divided by 12/);
  assert.match(html, /<section id="progress"/);
  for (const table of ['applications', 'job_requirements', 'showcase_items', 'improvements']) assert.ok(html.includes(`<code>${table}</code>`), table);
  assert.match(html, /href="\.\.\/05-relational-databases\/"/);
});

test('sections 7 to 14 carry one "more coming" line on the start page and no per-card marker', async () => {
  const html = await read('site/index.html');
  assert.equal((html.match(/More coming/g) ?? []).length, 1);
  assert.doesNotMatch(html, /Section planned/);
});

test('the 404 page is self-contained: inline tokens, no relative asset, home link fixed by a short script', async () => {
  const html = await read('site/404.html');
  assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"/);
  assert.doesNotMatch(html, /(?:href|src)="(?!data:|\.\/")/);
  assert.match(html, /--color-bg: #0c0e0c;/);
  assert.match(html, /<a id="home" href="\.\/">start page<\/a>/);
  assert.match(html, /location\.pathname\.indexOf\(prefix\) === 0 \? prefix : '\/'/);
  const strings = { en: await readJson('content/i18n/en.json') };
  assert.equal(render404({ tokensCss: await read('site/styles/tokens.css'), strings }), html);
});

test('every generated page has a description and no favicon request', async () => {
  for (const page of ['index', '404', 'project-repos/index', '05-relational-databases/index', '07-data-visualization/index', 'extensions/index']) {
    const html = await read(`site/${page}.html`);
    assert.match(html, /<meta name="description" content="[^"]{20,}">/, page);
    assert.match(html, /<link rel="icon" href="data:,">/, page);
  }
});
