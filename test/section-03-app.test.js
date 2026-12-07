// Section 3: the committed React build is static and token-styled; the source tests run when dependencies are installed.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readdir, readFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(root, 'site', '03-front-end-libraries', 'app');
const source = path.join(root, 'sections', '03-front-end-libraries');

async function exists(file) { try { await stat(file); return true; } catch { return false; } }

test('the built app has an index.html with relative asset paths only', async () => {
  const html = await readFile(path.join(app, 'index.html'), 'utf8');
  assert.match(html, /<title>[^<]+<\/title>/);
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (match[1].startsWith('data:')) continue; // inline icon
    assert.match(match[1], /^\.\//, `asset path ${match[1]} must be relative`);
    assert.ok(await exists(path.join(app, match[1])), match[1]);
  }
});

test('the built CSS takes its colours from the token layer (variables are defined once, in :root)', async () => {
  const [css] = (await readdir(path.join(app, 'assets'))).filter(name => name.endsWith('.css'));
  const text = await readFile(path.join(app, 'assets', css), 'utf8');
  const afterRoot = text.slice(text.indexOf('}') + 1);
  assert.doesNotMatch(afterRoot, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, 'no colour literals outside the token block');
  assert.match(afterRoot, /var\(--color-/);
});

test('the built bundle only mentions the React and SVG documentation hosts, and the page loads no external asset', async () => {
  const hosts = new Set();
  for (const name of await readdir(path.join(app, 'assets'))) {
    const text = await readFile(path.join(app, 'assets', name), 'utf8');
    for (const url of text.match(/https?:\/\/[^\s"'`)<>]+/g) ?? []) hosts.add(new URL(url).host);
  }
  assert.deepEqual([...hosts].sort(), ['react.dev', 'www.w3.org'].filter(host => hosts.has(host)));
  assert.doesNotMatch(await readFile(path.join(app, 'index.html'), 'utf8'), /https?:\/\//);
});

test('source files use no colour literals', async () => {
  const css = await readFile(path.join(source, 'src', 'styles.css'), 'utf8');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});

test('source tests (vitest) pass when dependencies are installed', t => {
  if (!spawnSyncOk(path.join(source, 'node_modules'))) return t.skip('run "npm ci" in sections/03-front-end-libraries to include the React tests');
  const run = spawnSync('npm', ['test', '--silent'], { cwd: source, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout.slice(-1500) + run.stderr.slice(-500));
});

function spawnSyncOk(dir) {
  return spawnSync('test', ['-d', dir]).status === 0;
}
