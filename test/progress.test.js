import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applicationShares, cycleProgress } from '../src/progress.js';

const slots = count => Array.from({ length: count }, (_, index) => ({ slot: index + 1, status: 'open' }));
const item = (id, application, status) => ({ id, application, status, title: `t${id}`, scope: 'baseline' });
const data = (count, improvements) => ({ cycle: { slots: count }, applications: slots(count), improvements });

test('an empty checklist is 0% with a share of 0, not NaN', () => {
  const result = cycleProgress(data(12, []));
  assert.equal(result.percent, 0);
  assert.equal(result.checklist, 0);
  assert.ok(result.shares.every(share => share.share === 0));
});

test('dropped items leave the checklist; an all-dropped application counts as empty', () => {
  const result = cycleProgress(data(12, [item(1, 1, 'dropped'), item(2, 1, 'dropped'), item(3, 2, 'closed'), item(4, 2, 'dropped')]));
  assert.equal(result.shares[0].checklist, 0);
  assert.equal(result.shares[1].checklist, 1);
  assert.equal(result.percent, 8.3); // 1 of 12 applications fully closed
});

test('each application is worth 1/12 whatever its checklist size', () => {
  const result = cycleProgress(data(12, [item(1, 1, 'closed'), item(2, 1, 'open'), item(3, 2, 'closed'), item(4, 2, 'closed'), item(5, 2, 'closed'), item(6, 2, 'open')]));
  assert.equal(result.percent, 10.4); // (1/2 + 3/4) / 12 = 10.416...
  assert.equal(result.closed, 4);
  assert.equal(result.checklist, 6);
});

test('all twelve fully closed is 100%', () => {
  const improvements = Array.from({ length: 12 }, (_, index) => item(index + 1, index + 1, 'closed'));
  assert.equal(cycleProgress(data(12, improvements)).percent, 100);
});

test('rounds to one decimal', () => {
  assert.equal(cycleProgress(data(12, [item(1, 1, 'closed'), item(2, 1, 'open'), item(3, 1, 'open')])).percent, 2.8);
});

test('the wrong number of slots, zero slots and malformed input throw clear errors', () => {
  assert.throws(() => cycleProgress({ cycle: { slots: 12 }, applications: slots(13), improvements: [] }), /Expected 12 application slots, found 13/);
  assert.throws(() => cycleProgress({ cycle: { slots: 12 }, applications: slots(11), improvements: [] }), /Expected 12 application slots, found 11/);
  assert.throws(() => cycleProgress({ cycle: { slots: 0 }, applications: [], improvements: [] }), /positive whole number/);
  assert.throws(() => cycleProgress({ applications: [], improvements: [] }), /positive whole number/);
  assert.throws(() => cycleProgress({ cycle: { slots: 1 }, applications: null, improvements: [] }), /must be arrays/);
  assert.throws(() => applicationShares({ cycle: { slots: 1 }, applications: slots(1), improvements: {} }), /must be arrays/);
  assert.throws(() => cycleProgress(data(12, [item(1, 1, 'finished')])), /Unknown improvement status for improvement 1/);
});

test('content/progress.json: the real file derives 7 checklist items for application 1', async () => {
  const real = JSON.parse(await readFile(new URL('../content/progress.json', import.meta.url), 'utf8'));
  const result = cycleProgress(real);
  assert.equal(result.slots, 12);
  assert.equal(result.shares[0].checklist, 7);
  assert.ok(result.shares.slice(1).every(share => share.checklist === 0));
});
