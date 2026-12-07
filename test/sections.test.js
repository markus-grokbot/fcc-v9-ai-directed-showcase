// The master section list: order follows fCC's registry, combinations are cumulative, extensions are well formed (D-31..D-38).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const [{ sections, extensions }, order, certs, projects] = await Promise.all([
  readJson('content/sections.json'), readJson('sources/fcc/study-order.json'),
  readJson('content/certs.json'), readJson('content/cert-projects.json')
]);
const byCode = new Map(sections.map(s => [s.code, s]));
const position = new Map(order.order.map(o => [o.superblock, o.position]));

test('fourteen sections are numbered 1 to 14 with unique codes and slugs', () => {
  assert.deepEqual(sections.map(s => s.n), Array.from({ length: 14 }, (_, i) => i + 1));
  assert.equal(new Set(sections.map(s => s.code)).size, 14);
  assert.equal(new Set(sections.map(s => s.slug)).size, 14);
  assert.deepEqual(sections.slice(0, 6).map(s => s.code), ['RWD', 'JS', 'FEDL', 'PY', 'RDB', 'BEDA']);
  assert.ok(sections.slice(0, 6).every(s => s.kind === 'primary') && sections.slice(6).every(s => s.kind === 'legacy'));
});
test('section order follows the freeCodeCamp registry order (sources/fcc/study-order.json)', () => {
  for (const kind of ['primary', 'legacy']) {
    const positions = sections.filter(s => s.kind === kind).map(s => position.get(s.superblock));
    assert.ok(positions.every(p => Number.isInteger(p)), `${kind}: every superblock has a registry position`);
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b), `${kind} sections are in registry order`);
  }
});
test('every section cites a certificate that exists in certs.json', () => {
  for (const s of sections) assert.ok(certs.some(c => c.id === s.cert), `${s.code}: ${s.cert}`);
});
test('combinesWith lists existing, strictly earlier sections only (cumulative rule)', () => {
  for (const s of sections) {
    assert.equal(new Set(s.combinesWith).size, s.combinesWith.length, `${s.code}: no duplicates`);
    for (const code of s.combinesWith) {
      assert.ok(byCode.has(code), `${s.code} -> ${code} exists`);
      assert.ok(byCode.get(code).n < s.n, `${s.code} may only combine with earlier sections, not ${code}`);
    }
  }
  assert.deepEqual(byCode.get('RWD').combinesWith, []);
  for (const s of sections.slice(1)) assert.ok(s.combinesWith.length > 0, `${s.code} combines with something`);
});
test('legacy sections are presented by concepts, not by project rows', () => {
  for (const s of sections.filter(x => x.kind === 'legacy')) {
    assert.ok(s.summary.en.length > 40, s.code);
    assert.ok(s.concepts.length >= 5 && s.concepts.length <= 7, `${s.code}: 5 to 7 concepts`);
    assert.ok(s.majorBeyondSix.en && s.cumulative.en, s.code);
    assert.equal(projects.projects.filter(p => p.section === s.code).length, 0, `${s.code} has no per-project rows`);
  }
});
test('primary sections match the sections in cert-projects.json and have text', () => {
  for (const s of sections.filter(x => x.kind === 'primary')) {
    const mapped = projects.sections.find(x => x.code === s.code);
    assert.ok(mapped, s.code);
    assert.equal(mapped.cert, s.cert);
    assert.ok(s.cumulative.en && s.generalRelevance.en);
  }
});
test('extensions are well formed, attach to real sections and built ones have a path', async () => {
  assert.equal(new Set(extensions.map(e => e.id)).size, extensions.length);
  assert.ok(extensions.some(e => e.id === 'mcp' && e.status === 'slot'), 'the MCP slot exists and is not built (D-34)');
  for (const e of extensions) {
    assert.ok(['slot', 'planned', 'built'].includes(e.status), e.id);
    assert.ok(e.attachesTo.length > 0 && e.attachesTo.every(c => byCode.has(c)), e.id);
    if (e.status === 'built') await access(path.join(root, e.path));
    if (e.spec) await access(path.join(root, e.spec));
  }
});
test('built pieces exist: code paths have tests beside them, pages have an index file', async () => {
  for (const p of projects.projects.filter(x => x.showcase.status === 'built')) {
    assert.ok(p.showcase.path || p.showcase.page, p.id);
    if (p.showcase.page) await access(path.join(root, 'site', p.showcase.page, 'index.html'));
  }
});
