import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { contrastRatio } from '../src/contrast.js';
import { tokensToCss } from '../scripts/build-tokens.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(await readFile(path.join(root, 'content/design-tokens.json'), 'utf8'));

test('design tokens: every colour is a hex value and the declared pairs meet WCAG AA (D-06)', () => {
  for (const [name, value] of Object.entries(tokens.color)) assert.match(value, /^#[0-9a-f]{6}$/i, name);
  for (const [fg, bg, min] of tokens.contrast.pairs) assert.ok(contrastRatio(tokens.color[fg], tokens.color[bg]) >= min, `${fg} on ${bg}`);
});

test('design tokens: committed tokens.css is the generated output', async () => {
  assert.equal(await readFile(path.join(root, 'site/styles/tokens.css'), 'utf8'), tokensToCss(tokens));
});

test('design tokens: style B is the base, token groups are complete', () => {
  assert.equal(tokens.style, 'B');
  for (const group of ['color', 'font', 'space', 'type', 'radius', 'breakpoint']) assert.ok(Object.keys(tokens[group]).length > 0, group);
});
