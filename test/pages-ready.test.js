// The site folder works as a static site under any path prefix (GitHub Pages project sites live under /<repo>/).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(file));
    else out.push(file);
  }
  return out;
}

async function exists(file) {
  try { await stat(file); return true; } catch { return false; }
}

test('site has a start page, a 404 page and .nojekyll', async () => {
  for (const file of ['index.html', '404.html', '.nojekyll']) assert.ok(await exists(path.join(site, file)), file);
});

test('no page uses a root-absolute path or an external stylesheet or script', async () => {
  for (const file of (await walk(site)).filter(f => f.endsWith('.html'))) {
    const html = await readFile(file, 'utf8');
    const rel = path.relative(site, file);
    assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/, `${rel}: root-absolute path`);
    assert.doesNotMatch(html, /<(?:link|script)[^>]+(?:href|src)="https?:/i, `${rel}: external asset`);
  }
});

test('every relative link and asset in the site resolves to a file or a folder with index.html', async () => {
  for (const file of (await walk(site)).filter(f => f.endsWith('.html'))) {
    const html = await readFile(file, 'utf8');
    for (const match of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
      const value = match[1];
      if (value === '' || /^(https?:|mailto:|#|data:)/.test(value)) continue;
      const target = path.resolve(path.dirname(file), value.split('#')[0].split('?')[0]);
      const info = await stat(target).catch(() => null);
      assert.ok(info, `${path.relative(site, file)}: broken link ${value}`);
      if (info.isDirectory()) assert.ok(await exists(path.join(target, 'index.html')), `${path.relative(site, file)}: ${value} has no index.html`);
    }
  }
});

test('built app bundles (if any) use relative asset paths', async () => {
  const app = path.join(site, '03-front-end-libraries', 'app', 'index.html');
  if (!await exists(app)) return;
  const html = await readFile(app, 'utf8');
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/);
});
