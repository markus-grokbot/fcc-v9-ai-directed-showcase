import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Python demos and the section 4 pieces (stdlib only; D-14). Skips with a message if python3 is missing.
const demos = ['micro-demos/python-concepts/py-oop', 'micro-demos/python-concepts/py-errors', 'sections/04-python'];
for (const dir of demos) {
  test(`python demo ${dir} passes its unittest suite`, t => {
    const cwd = path.join(root, dir);
    const run = spawnSync('python3', ['-B', '-m', 'unittest', '-q'], { cwd, encoding: 'utf8' });
    if (run.error) { t.skip('python3 not available'); return; }
    assert.equal(run.status, 0, run.stderr);
  });
}
