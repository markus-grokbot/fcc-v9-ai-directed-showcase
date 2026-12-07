// Application-pack repositories on the project-repos page (D-44).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(root, file), 'utf8');
const json = async file => JSON.parse(await read(file));

const data = await json('content/project-repos.json');
const allow = await json('content/link-allowlist.json');
const sections = (await json('content/sections.json')).sections;

test('every listed repo has a unique id, an allowlisted GitHub URL, a known section, a stack and a short description', () => {
  const ids = new Set();
  const order = sections.map(section => section.code);
  for (const repo of data.repos) {
    assert.ok(repo.id && !ids.has(repo.id), repo.id);
    ids.add(repo.id);
    assert.ok(allow.urls.includes(repo.url), repo.url);
    assert.match(repo.url, /^https:\/\/github.com\/MarkusIsaksson1982\/[A-Za-z0-9._-]+$/);
    assert.ok(order.includes(repo.section), `${repo.id} section ${repo.section}`);
    assert.ok(repo.stack.length >= 1, repo.id);
    assert.ok(repo.description.en.split(/[.!?]/).filter(Boolean).length <= 3, repo.id);
  }
});

test('listed repos follow curriculum study order and do not include excluded names', () => {
  const order = new Map(sections.map((section, index) => [section.code, index]));
  const indexes = data.repos.map(repo => order.get(repo.section));
  assert.deepEqual(indexes, [...indexes].sort((a, b) => a - b));
  const excluded = new Set(['order-inbox-ts', 'spec-guard-ts']);
  for (const repo of data.repos) assert.ok(!excluded.has(repo.id), repo.id);
});

test('the project-repos page lists every entry under its section heading and links only allowlisted URLs', async () => {
  const html = await read('site/project-repos/index.html');
  assert.match(html, /<h1>Project repos<\/h1>/);
  let cursor = 0;
  for (const section of sections) {
    const items = data.repos.filter(repo => repo.section === section.code);
    if (!items.length) {
      const gap = (data.gaps ?? []).find(item => item.section === section.code);
      if (gap) assert.match(html, new RegExp(`<h2>${section.n}\\. ${section.title}</h2><p class="meta">${gap.note.en}</p><`));
      else assert.doesNotMatch(html, new RegExp(`<h2>${section.n}\\. ${section.title}</h2>`));
      continue;
    }
    const heading = html.indexOf(`${section.n}. ${section.title}`, cursor);
    assert.ok(heading >= 0, section.code);
    cursor = heading;
    for (const repo of items) {
      const at = html.indexOf(repo.url, cursor);
      assert.ok(at >= 0, repo.id);
    }
  }
  assert.match(html, /<h2>2\. JavaScript<\/h2><p class="meta">No repository on this page is mainly JavaScript yet\./);
  const flywheel = html.indexOf('Data flywheel simulation');
  const ml = html.indexOf('Machine Learning with Python');
  assert.ok(flywheel > ml && ml >= 0);
});

test('the local-first repository mentions two stars only with the checked date', () => {
  const repo = data.repos.find(item => item.id === 'grok-bot-local-first');
  assert.equal(repo.stars.count, 2);
  assert.equal(repo.stars.checked, '2026-12-07');
  assert.match(repo.description.en, /2 stars/);
  assert.match(repo.description.en, /7 December 2026/);
});
