// Generic certificate art (D-44) follows the token file and the cert snapshot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatCertDate, renderCertificate } from '../src/certificate.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(root, file), 'utf8');
const json = async file => JSON.parse(await read(file));

test('formatCertDate spells the day in English', () => {
  assert.equal(formatCertDate('2026-11-30'), '30 November 2026');
  assert.equal(formatCertDate('2026-12-06'), '6 December 2026');
  assert.throws(() => formatCertDate('2026-13-40'), TypeError);
});

test('certificate art uses only token custom properties for colour and type, and keeps the wording generic', () => {
  const svg = renderCertificate({ holder: 'Markus Isaksson', section: 'Python', date: '2026-12-07', id: 'python-v9' });
  assert.match(svg, /var\(--color-cert-paper\)/);
  assert.match(svg, /var\(--font-mono\)/);
  assert.match(svg, />CERTIFICATE</);
  assert.match(svg, /Developer Certification/);
  assert.match(svg, /This certifies that/);
  assert.match(svg, /Signature/);
  assert.doesNotMatch(svg, /#[0-9a-fA-F]{3,8}|rgb\(|hsl\(/);
  assert.doesNotMatch(svg, /freeCodeCamp|🔥|QR|approximately 300|hours of work/i);
});

test('the six landing certificates match the 2026-12-07 snapshot when it is present', async t => {
  const certs = await json('content/certs.json');
  const primary = (await json('content/sections.json')).sections.filter(section => section.kind === 'primary');
  let snapshot;
  try {
    snapshot = await json('sources/cert-status-2026-12-07.json');
  } catch {
    return t.skip('certificate snapshot not present (public tree)');
  }
  for (const section of primary) {
    const row = certs.find(item => item.id === section.cert);
    const source = snapshot.certs[section.cert];
    assert.equal(row.earned, true, section.code);
    assert.equal(source.earned, true, section.code);
    assert.equal(row.date, source.date, section.code);
    assert.equal(row.verify, source.verify, section.code);
  }
});

test('landing certificates link each official verify URL beside the figure', async () => {
  const html = await read('site/index.html');
  const certs = (await json('content/certs.json')).filter(item => item.track === 'v9' && item.earned);
  assert.equal(certs.length, 6);
  for (const cert of certs) {
    assert.ok(html.includes(cert.verify), cert.id);
    assert.ok(html.includes(formatCertDate(cert.date)), cert.date);
  }
  await access(path.join(root, 'site/styles/tokens.css'));
});
