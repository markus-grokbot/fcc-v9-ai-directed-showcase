import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SECTIONS, CERT_FLAGS, blocksOf, dayOf, deriveExtract } from '../scripts/derive-fcc-extract.js';

const root = new URL('..', import.meta.url).pathname;
const readJson = async file => JSON.parse(await readFile(join(root, file), 'utf8'));

// Synthetic export and curriculum: invented ids, an invented email and token that must never come out.
const SECRET_EMAIL = 'someone@example.invalid';
const SECRET_TOKEN = 'tok_synthetic_0123456789';
function fixture() {
  const curriculum = { superblocks: {}, blocks: {} };
  for (const [slug] of SECTIONS) curriculum.superblocks[slug] = { blocks: [] };
  curriculum.superblocks['relational-databases-v9'] = {
    chapters: [{ modules: [
      { dashedName: 'sql', blocks: ['lecture-sql', 'quiz-sql'] },
      { moduleType: 'cert-project', dashedName: 'lab-one', blocks: ['lab-one'] }
    ] }]
  };
  curriculum.superblocks['data-visualization'] = { blocks: ['intro-dv', 'data-visualization-projects', 'learn-about-projects'] };
  curriculum.blocks['lecture-sql'] = { challengeOrder: [{ id: 'a1', title: 'Lecture A' }, { id: 'a2', title: 'Lecture B' }] };
  curriculum.blocks['quiz-sql'] = { challengeOrder: [{ id: 'a3', title: 'Quiz' }] };
  curriculum.blocks['lab-one'] = { challengeOrder: [{ id: 'p1', title: 'Build a Thing' }] };
  curriculum.blocks['intro-dv'] = { challengeOrder: [{ id: 'd1', title: 'Intro' }] };
  curriculum.blocks['data-visualization-projects'] = { challengeOrder: [{ id: 'd2', title: 'Visualize Data' }, { id: 'a1', title: 'Shared id' }] };
  curriculum.blocks['learn-about-projects'] = { challengeOrder: [{ id: 'd3', title: 'Talk about projects' }] };
  const day = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h);
  const dump = {
    email: SECRET_EMAIL,
    userToken: SECRET_TOKEN,
    name: 'Synthetic Person',
    username: 'synthetic-user-0001',
    usernameDisplay: 'Synthetic User',
    about: 'synthetic about text',
    location: 'Synthetic Town',
    githubProfile: 'synthetic-github-handle',
    linkedin: 'synthetic-linkedin-handle',
    website: 'synthetic-website',
    portfolio: [{ title: 'synthetic portfolio piece' }],
    experience: [{ company: 'Synthetic Company' }],
    id: 'synthetic-account-id',
    isRelationalDatabaseCertV9: true,
    completedChallenges: [
      { id: 'a1', completedDate: day(2026, 11, 20), challengeFiles: [{ contents: SECRET_TOKEN }] },
      { id: 'a1', completedDate: day(2026, 11, 19, 22), solution: 'synthetic-solution-text' },
      { id: 'a2', completedDate: day(2026, 11, 20) },
      { id: 'p1', completedDate: day(2026, 11, 22, 23, 30) },
      { id: 'd2', completedDate: day(2026, 12, 2) },
      { id: 'd3', completedDate: day(2026, 12, 2) },
      { id: 'zz', completedDate: day(2026, 12, 3) }
    ]
  };
  for (const flag of Object.values(CERT_FLAGS)) dump[flag] ??= false;
  const certs = Object.keys(CERT_FLAGS).map(id => ({ id, title: id, track: 'legacy', earned: id === 'relational-databases-v9', date: id === 'relational-databases-v9' ? '2026-11-22' : null }));
  return { dump, curriculum, certs, commit: '0'.repeat(40), exportDate: '2026-12-07' };
}

test('dayOf handles the autumn clock change and never echoes a bad value', () => {
  assert.equal(dayOf(Date.UTC(2026, 9, 24, 22, 30)), '2026-10-25'); // 00:30 CEST
  assert.equal(dayOf(Date.UTC(2026, 9, 25, 22, 59)), '2026-10-25'); // 23:59 CET
  assert.equal(dayOf(Date.UTC(2026, 9, 25, 23, 0)), '2026-10-26'); // 00:00 CET
  for (const bad of [Number.NaN, '2026-11-22T23:30:00.000Z', undefined]) {
    assert.throws(() => dayOf(bad), error => !/2026|NaN|undefined/.test(error.message));
  }
});

test('dayOf uses the Europe/Stockholm calendar day', () => {
  assert.equal(dayOf(Date.UTC(2026, 10, 22, 23, 30)), '2026-11-23');
  assert.equal(dayOf(Date.UTC(2026, 6, 1, 21, 59)), '2026-07-01');
  assert.equal(dayOf(Date.UTC(2026, 6, 1, 22, 0)), '2026-07-02');
  assert.throws(() => dayOf(Number.NaN));
});

test('blocksOf flags certification-project modules and older "-projects" blocks only', () => {
  const sql = fixture().curriculum.superblocks['relational-databases-v9'];
  assert.deepEqual(blocksOf(sql).map(b => [b.name, b.project]), [['lecture-sql', false], ['quiz-sql', false], ['lab-one', true]]);
  const dv = fixture().curriculum.superblocks['data-visualization'];
  assert.deepEqual(blocksOf(dv).map(b => [b.name, b.project]), [['intro-dv', false], ['data-visualization-projects', true], ['learn-about-projects', false]]);
});

test('deriveExtract counts, dates and projects; shared ids count once with their first day', () => {
  const result = deriveExtract(fixture());
  const sql = result.sections.find(s => s.slug === 'relational-databases-v9');
  assert.equal(sql.total, 4);
  assert.equal(sql.completed, 3);
  assert.equal(sql.firstDay, '2026-11-19');
  assert.equal(sql.lastDay, '2026-11-23');
  assert.deepEqual(sql.byMonth, { '2026-11': 3 });
  assert.deepEqual(sql.projects, [{ title: 'Build a Thing', date: '2026-11-23' }]);
  const dv = result.sections.find(s => s.slug === 'data-visualization');
  assert.equal(dv.total, 4);
  assert.deepEqual(dv.projects.map(p => p.title), ['Shared id', 'Visualize Data']);
  assert.equal(result.totals.completedChallenges, 6);
  assert.equal(result.totals.otherCurriculum, 1);
});

test('the extract carries no email, token, name, id or solution text', () => {
  const text = JSON.stringify(deriveExtract(fixture()));
  for (const forbidden of [SECRET_EMAIL, SECRET_TOKEN, 'Synthetic Person', 'example.invalid', 'synthetic-solution-text', 'synthetic-user-0001', 'Synthetic User', 'synthetic about text', 'Synthetic Town', 'synthetic-github-handle', 'synthetic-linkedin-handle', 'synthetic-website', 'synthetic portfolio piece', 'Synthetic Company', 'synthetic-account-id', '"a1"', '"p1"', '"zz"', 'challengeFiles']) {
    assert.ok(!text.includes(forbidden), forbidden);
  }
});

test('a challenge listed in a project block and in an ordinary block is still a project', () => {
  const input = fixture();
  input.curriculum.superblocks['data-visualization'] = { blocks: ['data-visualization-projects', 'intro-dv'] };
  input.curriculum.blocks['intro-dv'] = { challengeOrder: [{ id: 'd2', title: 'Visualize Data' }] };
  const dv = deriveExtract(input).sections.find(s => s.slug === 'data-visualization');
  assert.deepEqual(dv.projects.map(p => p.title), ['Shared id', 'Visualize Data']);
  assert.equal(dv.total, 2);
});

test('distinct totals add up: matched in showcase sections plus other curriculum equals all completed', () => {
  const totals = deriveExtract(fixture()).totals;
  assert.equal(totals.matchedInShowcaseSections + totals.otherCurriculum, totals.completedChallenges);
});

test('a certificate flag that disagrees with certs.json stops the derivation', () => {
  const input = fixture();
  input.dump.isPythonCertV9 = true;
  assert.throws(() => deriveExtract(input), /python-v9/);
});

test('a missing superblock or block is an error, not a silent gap', () => {
  const noBlock = fixture();
  delete noBlock.curriculum.blocks['quiz-sql'];
  assert.throws(() => deriveExtract(noBlock), /quiz-sql/);
  const noSuper = fixture();
  delete noSuper.curriculum.superblocks['python-v9'];
  assert.throws(() => deriveExtract(noSuper), /python-v9/);
});

test('committed extract: allowed keys only, consistent counts, certificates agree with certs.json', async () => {
  const extract = await readJson('content/fcc-extract.json');
  assert.deepEqual(Object.keys(extract), ['note', 'exportDate', 'curriculumCommit', 'totals', 'certs', 'sections']);
  assert.match(extract.curriculumCommit, /^[0-9a-f]{40}$/);
  assert.deepEqual(extract.sections.map(s => s.slug), SECTIONS.map(([slug]) => slug));
  const sectionKeys = ['slug', 'title', 'total', 'completed', 'firstDay', 'lastDay', 'byMonth', 'projects'];
  const certsFile = await readJson('content/certs.json');
  for (const section of extract.sections) {
    assert.deepEqual(Object.keys(section), sectionKeys);
    assert.ok(section.completed <= section.total, section.slug);
    assert.equal(Object.values(section.byMonth).reduce((a, b) => a + b, 0), section.completed, section.slug);
    for (const project of section.projects) {
      assert.deepEqual(Object.keys(project), ['title', 'date']);
      assert.match(project.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(project.title.length < 80);
    }
  }
  assert.equal(extract.totals.matchedInShowcaseSections + extract.totals.otherCurriculum, extract.totals.completedChallenges);
  assert.ok(extract.sections.reduce((n, s) => n + s.completed, 0) >= extract.totals.matchedInShowcaseSections, 'shared challenges are counted in each section that lists them');
  assert.equal(extract.certs.length, certsFile.length);
  for (const cert of extract.certs) {
    const known = certsFile.find(c => c.id === cert.id);
    assert.equal(cert.earned, known.earned);
    assert.equal(cert.date, known.earned ? known.date : null);
  }
  const text = JSON.stringify(extract);
  assert.doesNotMatch(text, /@|https?:|challengeFiles|userToken|"completedDate"/i);
  assert.ok(Buffer.byteLength(text) < 60000);
});
