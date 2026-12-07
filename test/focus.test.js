import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { normalizeFocus, planFocus, describeFocus, applyFocus } from '../site/project-repos/focus.js';

const root = new URL('..', import.meta.url).pathname;
const readJson = async file => JSON.parse(await readFile(join(root, file), 'utf8'));
const read = file => readFile(join(root, file), 'utf8');

// A minimal stand-in for the parts of the DOM that applyFocus touches.
function node(dataset = {}, text = '') {
  const attributes = {};
  return { dataset, hidden: false, textContent: text, attributes, setAttribute(name, value) { attributes[name] = value; }, removeAttribute(name) { delete attributes[name]; } };
}
function fakeDoc({ tags, repos, groups, certs }) {
  const nodes = {
    '[data-focus-tag]': tags.map(tag => node({ focusTag: tag.tag, stack: tag.stack.join(' '), sections: tag.sections.join(' ') }, tag.label)),
    '[data-repo]': repos.map(repo => node({ stack: repo.stack.join(' '), section: repo.section })),
    '[data-group]': groups.map(code => node({ group: code })),
    '[data-cert-section]': certs.map(code => node({ certSection: code }))
  };
  const single = { '#focus-bar': node({ }), '#focus-message': node({}), '#focus-certs': node({}) };
  single['#focus-bar'].hidden = true; single['#focus-certs'].hidden = true;
  return { nodes, single, querySelector: selector => single[selector] ?? null, querySelectorAll: selector => nodes[selector] ?? [] };
}

const tags = [
  { tag: 'typescript', label: 'TypeScript', stack: ['typescript'], sections: ['FEDL'] },
  { tag: 'javascript', label: 'JavaScript', stack: ['javascript', 'node.js'], sections: ['JS'] },
  { tag: 'python', label: 'Python', stack: ['python'], sections: ['PY'] }
];
const repos = [
  { stack: ['typescript', 'react'], section: 'FEDL' },
  { stack: ['python'], section: 'PY' },
  { stack: ['typescript'], section: 'ML' },
  { stack: ['node.js'], section: 'BEDA' }
];

test('normalizeFocus accepts short lower-case tags only', () => {
  assert.equal(normalizeFocus('TypeScript'), 'typescript');
  assert.equal(normalizeFocus(' html-css '), 'html-css');
  for (const bad of [null, undefined, '', '<script>', 'a'.repeat(33), 'type script', '../x']) assert.equal(normalizeFocus(bad), '');
});

test('planFocus shows matching repos, their groups, and the tag certificates', () => {
  const plan = planFocus({ tags, repos, groups: [{ section: 'JS' }, { section: 'FEDL' }, { section: 'PY' }, { section: 'BEDA' }, { section: 'ML' }], certs: [{ section: 'FEDL' }, { section: 'PY' }], focus: 'typescript' });
  assert.deepEqual(plan.repos, [true, false, true, false]);
  assert.deepEqual(plan.groups, [false, true, false, false, true]);
  assert.deepEqual(plan.certs, [true, false]);
  assert.deepEqual(plan.counts, { repos: 2, certs: 1 });
  assert.equal(describeFocus(plan, 'typescript'), 'Focus: TypeScript. Showing 2 repositories and 1 certificate.');
});

test('a focus with no repos still keeps its own group and certificate (the JavaScript gap)', () => {
  const plan = planFocus({ tags, repos: [repos[1]], groups: [{ section: 'JS' }, { section: 'PY' }], certs: [{ section: 'JS' }], focus: 'javascript' });
  assert.deepEqual(plan.repos, [false]);
  assert.deepEqual(plan.groups, [true, false]);
  assert.deepEqual(plan.certs, [true]);
  assert.match(describeFocus(plan, 'javascript'), /Showing 0 repositories and 1 certificate\./);
});

test('an unknown or missing focus shows everything', () => {
  const plan = planFocus({ tags, repos, groups: [{ section: 'JS' }], certs: [{ section: 'JS' }], focus: 'cobol' });
  assert.equal(plan.known, false);
  assert.ok(plan.repos.every(Boolean) && plan.groups.every(Boolean));
  assert.ok(plan.certs.every(shown => !shown));
  assert.equal(describeFocus(plan, 'cobol'), 'There is no focus called “cobol”. Showing all repositories.');
  assert.equal(describeFocus(plan, ''), '');
});

test('applyFocus hides and shows nodes, writes the message as text, marks the current tag', () => {
  const doc = fakeDoc({ tags, repos, groups: ['JS', 'FEDL', 'PY', 'BEDA', 'ML'], certs: ['JS', 'FEDL', 'PY'] });
  applyFocus(doc, '?focus=typescript');
  assert.deepEqual(doc.nodes['[data-repo]'].map(n => n.hidden), [false, true, false, true]);
  assert.deepEqual(doc.nodes['[data-group]'].map(n => n.hidden), [true, false, true, true, false]);
  assert.deepEqual(doc.nodes['[data-cert-section]'].map(n => n.hidden), [true, false, true]);
  assert.equal(doc.single['#focus-certs'].hidden, false);
  assert.equal(doc.single['#focus-bar'].hidden, false);
  assert.match(doc.single['#focus-message'].textContent, /^Focus: TypeScript\./);
  assert.equal(doc.nodes['[data-focus-tag]'][0].attributes['aria-current'], 'true');
  assert.equal(doc.nodes['[data-focus-tag]'][1].attributes['aria-current'], undefined);
});

test('applyFocus with no focus leaves everything visible and the bar hidden', () => {
  const doc = fakeDoc({ tags, repos, groups: ['JS', 'FEDL'], certs: ['JS'] });
  applyFocus(doc, '');
  assert.ok(doc.nodes['[data-repo]'].every(n => !n.hidden));
  assert.ok(doc.nodes['[data-group]'].every(n => !n.hidden));
  assert.equal(doc.single['#focus-bar'].hidden, true);
  assert.equal(doc.single['#focus-certs'].hidden, true);
});

test('applyFocus never puts the raw parameter into markup', () => {
  const doc = fakeDoc({ tags, repos, groups: [], certs: [] });
  applyFocus(doc, '?focus=%3Cimg%20src%3Dx%3E');
  assert.doesNotMatch(doc.single['#focus-message'].textContent, /<img/);
  assert.equal(doc.single['#focus-message'].textContent, '');
});

test('the built project-repos page carries the data the filter reads', async () => {
  const html = await read('site/project-repos/index.html');
  const focusTags = (await readJson('content/focus-tags.json')).tags;
  const repoData = (await readJson('content/project-repos.json')).repos;
  for (const tag of focusTags) assert.match(html, new RegExp(`data-focus-tag="${tag.tag}"`), tag.tag);
  assert.equal((html.match(/<article class="repo card" data-repo /g) ?? []).length, repoData.length);
  assert.match(html, /<script type="module" src="\.\/focus\.js"><\/script>/);
  assert.match(html, /<div id="focus-bar" class="focus-bar" role="status" hidden>/);
  const certs = html.match(/data-cert-section="[A-Z]+" hidden/g) ?? [];
  assert.equal(certs.length, 6);
  assert.match(html, /data-stack="typescript"/);
});

test('every focus tag matches something: a repo, or a section with a certificate', async () => {
  const focusTags = (await readJson('content/focus-tags.json')).tags;
  const repoData = (await readJson('content/project-repos.json')).repos;
  const primary = new Set((await readJson('content/sections.json')).sections.filter(s => s.kind === 'primary').map(s => s.code));
  for (const tag of focusTags) {
    const repoHit = repoData.some(repo => repo.stack.some(name => tag.stack.map(x => x.toLowerCase()).includes(name.toLowerCase())));
    const certHit = tag.sections.some(code => primary.has(code));
    assert.ok(repoHit || certHit, tag.tag);
    for (const code of tag.sections) assert.ok((await readJson('content/sections.json')).sections.some(s => s.code === code), `${tag.tag}: ${code}`);
  }
});

test('typescript deep link: the repos it should show are the TypeScript ones', async () => {
  const repoData = (await readJson('content/project-repos.json')).repos;
  const tag = (await readJson('content/focus-tags.json')).tags.find(t => t.tag === 'typescript');
  const plan = planFocus({
    tags: [{ ...tag, stack: tag.stack.map(x => x.toLowerCase()) }],
    repos: repoData.map(repo => ({ stack: repo.stack.map(x => x.toLowerCase()), section: repo.section })),
    groups: [], certs: [], focus: 'typescript'
  });
  const shown = repoData.filter((_, i) => plan.repos[i]).map(r => r.id);
  assert.ok(shown.includes('inbox-agent-ts') && shown.includes('hybrid-audit-ts'));
  assert.ok(!shown.includes('desk-and-room'));
});
