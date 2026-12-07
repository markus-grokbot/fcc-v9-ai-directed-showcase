import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async p => JSON.parse(await readFile(path.join(root, p), 'utf8'));
const data = await read('content/cert-projects.json');
const certs = await read('content/certs.json');
// The pinned curriculum snapshot is kept private (D-28); the snapshot check below skips where it is absent (the public tree).
const intro = await read('sources/fcc/intro-subset.json').catch(() => null);
const codes = ['RWD', 'JS', 'FEDL', 'PY', 'RDB', 'BEDA'];

test('cert projects: six sections, each tied to an earned v9 cert, in FCC order', () => {
  assert.deepEqual(data.sections.map(s => s.code), codes);
  for (const s of data.sections) {
    const cert = certs.find(c => c.id === s.cert);
    assert.ok(cert && cert.track === 'v9' && cert.earned && cert.section === s.code, s.code);
    for (const key of ['overview', 'generalRelevance', 'coherence']) assert.ok(s[key].en.length > 20, `${s.code}.${key}`);
  }
});

test('cert projects: five v9 projects per section, PY adds the three Scientific-Computing-only projects', () => {
  for (const code of codes) {
    const rows = data.projects.filter(p => p.section === code);
    assert.equal(rows.filter(p => p.origin === 'v9').length, 5, code);
    assert.equal(rows.filter(p => p.origin === 'scicomp-only').length, code === 'PY' ? 3 : 0, code);
  }
  assert.equal(new Set(data.projects.map(p => p.id)).size, data.projects.length, 'unique ids');
});

test('cert projects: FCC titles and blocks match the pinned FCC snapshot', async t => {
  if (!intro) return t.skip('curriculum snapshot not present (public tree)');
  const sci = new Set((await read('sources/fcc/superblocks/scientific-computing-with-python.json')).blocks);
  const sciTitles = new Map();
  for (const block of [...sci].filter(b => b.endsWith('-project'))) sciTitles.set(block, (await readFile(path.join(root, 'sources/fcc/project-titles', `${block}.txt`), 'utf8')).trim());
  for (const p of data.projects) {
    if (p.origin === 'v9') {
      const section = data.sections.find(s => s.code === p.section);
      const modules = intro[section.cert].modules;
      assert.equal(modules[p.fcc.block], p.fcc.title, `${p.id}: title for ${p.fcc.block}`);
      const sb = await read(`sources/fcc/superblocks/${section.cert}.json`);
      const certProjectBlocks = sb.chapters.flatMap(c => c.modules).filter(m => m.moduleType === 'cert-project').map(m => m.dashedName);
      assert.ok(certProjectBlocks.includes(p.fcc.block), `${p.id}: ${p.fcc.block} is a v9 cert-project module`);
    } else {
      assert.ok(sci.has(p.fcc.block), `${p.id}: ${p.fcc.block} is a Scientific Computing block`);
      assert.equal(sciTitles.get(p.fcc.block), p.fcc.title, p.id);
    }
  }
});

test('cert projects: every row has ground, relevance, a valid adaptation level and an honest basis', () => {
  for (const p of data.projects) {
    assert.ok(p.codeGround.length >= 2, p.id);
    assert.ok(p.relevance.en.length > 20 && p.showcase.title && p.adaptation.note.en, p.id);
    assert.ok(['low', 'medium', 'high'].includes(p.adaptation.level), p.id);
    assert.ok(['planned', 'built'].includes(p.showcase.status), p.id);
    assert.ok(p.groundBasis, p.id);
  }
});

test('cert projects: built code has a test file next to it, built pages exist; planned pieces have neither', async () => {
  for (const p of data.projects) {
    if (p.showcase.status === 'built') {
      assert.ok(p.showcase.path || p.showcase.page, p.id);
      if (p.showcase.path) {
        await access(path.join(root, p.showcase.path));
        if (p.showcase.path.endsWith('.py')) {
          const dir = path.dirname(p.showcase.path);
          await access(path.join(root, dir, `test_${path.basename(p.showcase.path)}`));
        } else {
          assert.ok(p.showcase.test, `${p.id}: non-Python code names its test file`);
        }
      }
      if (p.showcase.test) await access(path.join(root, p.showcase.test));
      if (p.showcase.page) await access(path.join(root, 'site', p.showcase.page, 'index.html'));
    } else {
      assert.equal(p.showcase.path, undefined, p.id);
      assert.equal(p.showcase.page, undefined, p.id);
      assert.equal(p.showcase.test, undefined, p.id);
    }
  }
});

test('cert projects: far-apart sections are adapted more than coherent ones (t896u)', () => {
  const score = code => { const rows = data.projects.filter(p => p.section === code); return rows.reduce((n, p) => n + { low: 0, medium: 1, high: 2 }[p.adaptation.level], 0) / rows.length; };
  assert.ok(score('PY') > score('RWD'), 'Python (far apart) adapted more than RWD (coherent)');
  assert.ok(score('PY') > score('RDB'), 'Python adapted more than RDB (coherent)');
  assert.ok(score('JS') > score('RDB'), 'JavaScript adapted more than RDB');
});
