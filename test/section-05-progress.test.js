import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { cycleProgress } from '../src/progress.js';

const run = promisify(execFile);
const root = new URL('..', import.meta.url).pathname;
const section = join(root, 'sections/05-relational-databases');
const files = { schema: join(section, 'progress.sql'), seed: join(section, 'progress_seed.sql'), queries: join(section, 'progress_queries.sql'), script: join(section, 'make_progress_seed.py') };
const SKIP_PG = 'PostgreSQL server binaries (initdb, pg_ctl, postgres, psql) not found under /usr/lib/postgresql/*/bin';
const readJson = async file => JSON.parse(await readFile(join(root, file), 'utf8'));

const findBinary = name => {
  const result = spawnSync('sh', ['-c', `printf '%s\\n' /usr/lib/postgresql/*/bin/${name}`], { encoding: 'utf8' });
  return result.stdout.split('\n').find(file => file.endsWith(`/${name}`) && !file.includes('*'));
};

const namedBlocks = text => text.split(/^-- name: /m).slice(1).map(block => {
  const breakAt = block.indexOf('\n');
  return { name: block.slice(0, breakAt).trim(), body: block.slice(breakAt + 1).trim() };
});

let pg = null;
const needsPg = t => {
  if (!pg) { t.skip(SKIP_PG); return false; }
  return true;
};

describe('progress data files', () => {
  test('progress.json has 12 slots, resolvable references and honest statuses', async () => {
    const progress = await readJson('content/progress.json');
    assert.deepEqual(progress.applications.map(a => a.slot), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(progress.cycle.slots, 12);
    const requirements = new Map(progress.requirements.map(r => [r.id, r]));
    const sections = (await readJson('content/sections.json')).sections.map(s => `section-${s.code}`);
    const items = new Set([...sections, ...progress.siteItems.map(s => s.id)]);
    const tags = new Set((await readJson('content/focus-tags.json')).tags.map(t => t.tag));
    for (const improvement of progress.improvements) {
      const requirement = requirements.get(improvement.requirement);
      assert.ok(requirement, `improvement ${improvement.id} has a requirement`);
      assert.equal(requirement.application, improvement.application, `improvement ${improvement.id} and its requirement share an application`);
      assert.ok(items.has(improvement.item), `improvement ${improvement.id} points at a known item (${improvement.item})`);
      if (improvement.status === 'closed') {
        assert.match(improvement.commit, /^[0-9a-f]{7,40}$/);
        assert.match(improvement.closedOn, /^\d{4}-\d{2}-\d{2}$/);
      } else {
        assert.equal(improvement.commit, null);
        assert.equal(improvement.closedOn, null);
      }
    }
    for (const requirement of progress.requirements) if (requirement.focus) assert.ok(tags.has(requirement.focus), requirement.focus);
    for (const application of progress.applications) if (application.focus) assert.ok(tags.has(application.focus));
  });

  test('no company names, ads or personal fields are stored in the progress rows', async () => {
    const text = await readFile(join(root, 'content/progress.json'), 'utf8');
    assert.doesNotMatch(text, /@|https?:\/\//);
    const progress = JSON.parse(text);
    for (const application of progress.applications) {
      assert.equal(application.status, 'open');
      assert.equal(application.title, null);
    }
  });

  test('application 1 checklist: baseline items plus one pending ad-specific item', async () => {
    const progress = await readJson('content/progress.json');
    const mine = progress.improvements.filter(i => i.application === 1);
    assert.equal(mine.filter(i => i.scope === 'baseline').length, 6);
    assert.equal(mine.filter(i => i.scope === 'ad' && i.status === 'pending').length, 1);
    assert.ok(mine.every(i => i.status !== 'dropped'));
  });

  test('cycleProgress counts only closed items, 1/12 per application', async () => {
    const progress = await readJson('content/progress.json');
    const closed = progress.improvements.filter(i => i.application === 1 && i.status === 'closed').length;
    const checklist = progress.improvements.filter(i => i.application === 1 && i.status !== 'dropped').length;
    const result = cycleProgress(progress);
    assert.equal(result.slots, 12);
    assert.equal(result.closed, closed);
    assert.equal(result.checklist, checklist);
    assert.equal(result.percent, Math.round((closed / checklist / 12) * 1000) / 10);
    assert.equal(cycleProgress({ ...progress, improvements: [] }).percent, 0);
    const all = progress.improvements.map(i => ({ ...i, status: 'closed' }));
    assert.equal(cycleProgress({ ...progress, improvements: all }).percent, Math.round((1 / 12) * 1000) / 10);
  });

  test('the baseline snapshot is 0%', async () => {
    const progress = await readJson('content/progress.json');
    const baseline = progress.snapshots.find(s => s.label === 'baseline');
    assert.equal(baseline.closed, 0);
    assert.equal(baseline.takenOn, '2026-12-07');
  });

  test('make_progress_seed.py --check matches progress_seed.sql', () => {
    const result = spawnSync('python3', [files.script, '--check'], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  });

  test('progress_seed.sql is INSERT rows only and has no email, token or url', async () => {
    const seed = await readFile(files.seed, 'utf8');
    const lines = seed.trim().split('\n');
    assert.ok(lines.every(line => line.startsWith('INSERT INTO ')));
    assert.doesNotMatch(seed, /@|https?:\/\/(?!github\.com\/)/);
  });
});

describe('progress database', { concurrency: false }, () => {
  before(async () => {
    const initdb = findBinary('initdb');
    const pgCtl = findBinary('pg_ctl');
    const postgres = findBinary('postgres');
    const psql = findBinary('psql');
    if (!initdb || !pgCtl || !postgres || !psql) return;
    const dir = await mkdtemp(join(tmpdir(), 'showcase-s5p-'));
    const env = { ...process.env, PGHOST: dir, PGPORT: '54332', PGUSER: 'showcase', PGDATABASE: 'postgres' };
    const psqlArgs = ['-h', dir, '-p', '54332', '-U', 'showcase', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-X', '-q', '-A', '-t', '-F', '|'];
    const runSql = sql => run(psql, [...psqlArgs, '-c', sql], { env });
    const runFile = file => run(psql, [...psqlArgs, '-f', file], { env });
    const syncSql = sql => spawnSync(psql, [...psqlArgs, '-c', sql], { env, encoding: 'utf8' });
    const script = sql => spawnSync(psql, [...psqlArgs, '-f', '-'], { env, input: sql, encoding: 'utf8' });
    try {
      await run(initdb, ['-A', 'trust', '-U', 'showcase', '--no-sync', '--locale=C', '-E', 'UTF8', dir]);
      await run(pgCtl, ['-D', dir, '-l', join(dir, 'server.log'), '-o', `-k ${dir} -c listen_addresses='' -p 54332`, '-w', 'start']);
      await runFile(files.schema);
      await runFile(files.seed);
      pg = { dir, env, pgCtl, runSql, syncSql, script };
    } catch (error) {
      spawnSync(pgCtl, ['-D', dir, '-m', 'fast', '-w', 'stop'], { env });
      await rm(dir, { recursive: true, force: true });
      throw error;
    }
  });

  after(async () => {
    if (!pg) return;
    spawnSync(pg.pgCtl, ['-D', pg.dir, '-m', 'fast', '-w', 'stop'], { env: pg.env });
    await rm(pg.dir, { recursive: true, force: true });
    pg = null;
  });

  const value = async sql => (await pg.runSql(sql)).stdout.trim();

  test('row counts match the extract and the content files', async t => {
    if (!needsPg(t)) return;
    const extract = await readJson('content/fcc-extract.json');
    const progress = await readJson('content/progress.json');
    assert.equal(await value('SELECT count(*) FROM applications'), '12');
    assert.equal(await value('SELECT count(*) FROM fcc_certs'), String(extract.certs.length));
    assert.equal(await value('SELECT count(*) FROM fcc_sections'), String(extract.sections.length));
    assert.equal(await value('SELECT count(*) FROM fcc_projects'), String(extract.sections.reduce((n, s) => n + s.projects.length, 0)));
    assert.equal(await value('SELECT sum(challenges_done) FROM fcc_sections'), String(extract.sections.reduce((n, s) => n + s.completed, 0)));
    assert.equal(await value('SELECT count(*) FROM improvements'), String(progress.improvements.length));
    assert.equal(await value("SELECT count(*) FROM showcase_items WHERE kind = 'section'"), '14');
    const pieces = (await readJson('content/cert-projects.json')).projects.length;
    assert.equal(await value("SELECT count(*) FROM showcase_items WHERE kind = 'piece'"), String(pieces));
    const repos = (await readJson('content/project-repos.json')).repos.length;
    assert.equal(await value("SELECT count(*) FROM showcase_items WHERE kind = 'repo'"), String(repos));
  });

  test('every earned certificate has a day and every section with work has days', async t => {
    if (!needsPg(t)) return;
    assert.equal(await value('SELECT count(*) FROM fcc_certs WHERE earned AND earned_on IS NULL'), '0');
    assert.equal(await value('SELECT earned_on FROM fcc_certs WHERE slug = \'responsive-web-design-v9\''), '2026-11-30');
    assert.equal(await value("SELECT count(*) FROM fcc_sections WHERE cert_slug IS NULL"), '0');
  });

  test('cycle_progress equals the JavaScript derivation', async t => {
    if (!needsPg(t)) return;
    const progress = await readJson('content/progress.json');
    const js = cycleProgress(progress);
    const row = (await value('SELECT slots, closed, checklist, percent FROM cycle_progress')).split('|');
    assert.equal(Number(row[0]), js.slots);
    assert.equal(Number(row[1]), js.closed);
    assert.equal(Number(row[2]), js.checklist);
    assert.equal(Number(row[3]), js.percent);
    const first = (await value('SELECT checklist, closed FROM application_progress WHERE slot = 1')).split('|').map(Number);
    assert.deepEqual(first, [js.shares[0].checklist, js.shares[0].closed]);
    assert.equal(await value('SELECT count(*) FROM application_progress WHERE slot > 1 AND checklist = 0 AND share = 0'), '11');
  });

  test('the baseline snapshot is 0% and the live figure is above it', async t => {
    if (!needsPg(t)) return;
    assert.equal(await value("SELECT closed FROM progress_snapshots WHERE label = 'baseline'"), '0');
    assert.ok(Number(await value('SELECT percent FROM cycle_progress')) > 0);
  });

  test('dropping an improvement changes the figure by the stated rule', async t => {
    if (!needsPg(t)) return;
    const result = pg.script("BEGIN;\nUPDATE improvements SET status = 'dropped' WHERE id = 7;\nSELECT percent, checklist FROM cycle_progress;\nROLLBACK;\n");
    assert.equal(result.status, 0, result.stderr);
    const probe = result.stdout.trim().split('|');
    const progress = await readJson('content/progress.json');
    const without = progress.improvements.map(item => (item.id === 7 ? { ...item, status: 'dropped' } : item));
    const js = cycleProgress({ ...progress, improvements: without });
    assert.equal(Number(probe[0]), js.percent);
    assert.equal(Number(probe[1]), js.checklist);
    assert.equal(await value('SELECT checklist FROM application_progress WHERE slot = 1'), '7');
  });

  test('constraints reject bad rows', async t => {
    if (!needsPg(t)) return;
    const bad = [
      ['a 13th slot', "INSERT INTO applications (slot) VALUES (13)"],
      ['a closed improvement without a commit', "UPDATE improvements SET status = 'closed', closed_on = '2026-12-07', commit_sha = NULL WHERE id = 7"],
      ['an open improvement with a commit', "UPDATE improvements SET commit_sha = 'abcdef1' WHERE id = 7"],
      ['a malformed commit', "UPDATE improvements SET commit_sha = 'XYZ' WHERE id = 1"],
      ['a requirement from another application', "INSERT INTO improvements (id, application_slot, requirement_id, item_id, scope, title, status) VALUES (99, 2, 1, 'site-whole', 'ad', 'x', 'open')"],
      ['an unknown item', "INSERT INTO improvements (id, application_slot, requirement_id, item_id, scope, title, status) VALUES (99, 1, 1, 'nope', 'ad', 'x', 'open')"],
      ['a chosen slot without an ad title', "UPDATE applications SET status = 'chosen' WHERE slot = 2"],
      ['a chosen slot with a day but no title', "UPDATE applications SET status = 'chosen', chosen_on = '2026-12-08' WHERE slot = 2"],
      ['a chosen slot with a title but no day', "UPDATE applications SET status = 'chosen', title = 'x' WHERE slot = 2"],
      ['an open slot that already has a title', "UPDATE applications SET title = 'x' WHERE slot = 2"],
      ['a closed improvement with a day but no commit', "UPDATE improvements SET status = 'closed', closed_on = '2026-12-07' WHERE id = 7"],
      ['a closed improvement with a commit but no day', "UPDATE improvements SET status = 'closed', commit_sha = 'abcdef1' WHERE id = 7"],
      ['an open improvement with only a day', "UPDATE improvements SET closed_on = '2026-12-07' WHERE id = 7"],
      ['a section with work but one day missing', "UPDATE fcc_sections SET last_day = NULL WHERE slug = 'python-v9'"],
      ['a section whose last day is before its first', "UPDATE fcc_sections SET last_day = '2020-01-01' WHERE slug = 'python-v9'"],
      ['a section with no work but a day', "UPDATE fcc_sections SET first_day = '2026-12-07', last_day = '2026-12-07' WHERE slug = 'full-stack-developer-v9'"],
      ['an unknown focus tag', "UPDATE applications SET focus = 'cobol' WHERE slot = 2"],
      ['more challenges done than exist', "UPDATE fcc_sections SET challenges_done = challenges_total + 1 WHERE slug = 'python-v9'"],
      ['an earned certificate without a day', "UPDATE fcc_certs SET earned_on = NULL WHERE slug = 'python-v9'"],
      ['a month that is not the first', "INSERT INTO fcc_activity (section_slug, month, completed) VALUES ('python-v9', '2026-12-15', 1)"]
    ];
    for (const [label, sql] of bad) {
      const result = pg.syncSql(sql);
      assert.notEqual(result.status, 0, `${label} should be rejected`);
    }
  });

  test('activity per section adds up to the completed count, and sections have both days or neither', async t => {
    if (!needsPg(t)) return;
    assert.equal(await value('SELECT count(*) FROM fcc_sections AS s WHERE s.challenges_done <> coalesce((SELECT sum(completed) FROM fcc_activity AS a WHERE a.section_slug = s.slug), 0)'), '0');
    assert.equal(await value('SELECT count(*) FROM fcc_sections WHERE (first_day IS NULL) <> (last_day IS NULL)'), '0');
  });

  test('SQL and JavaScript agree on every closed/checklist combination up to 12, with a second application beside it', async t => {
    if (!needsPg(t)) return;
    const base = await readJson('content/progress.json');
    const insert = (id, slot, requirement, status) => `INSERT INTO improvements (id, application_slot, requirement_id, item_id, scope, title, status, closed_on, commit_sha) VALUES (${id}, ${slot}, ${requirement}, 'site-whole', 'baseline', 't', '${status}', ${status === 'closed' ? "'2026-12-07'" : 'NULL'}, ${status === 'closed' ? "'abcdef1'" : 'NULL'});`;
    for (let total = 0; total <= 12; total += 1) {
      for (let closed = 0; closed <= total; closed += 1) {
        const lines = ['DELETE FROM improvements;', 'DELETE FROM job_requirements;', "INSERT INTO job_requirements (id, application_slot, kind, name) VALUES (1, 1, 'baseline', 'a'), (2, 2, 'baseline', 'b');"];
        const improvements = [];
        for (let n = 0; n < total; n += 1) {
          const status = n < closed ? 'closed' : 'open';
          lines.push(insert(n + 1, 1, 1, status));
          improvements.push({ id: n + 1, application: 1, status, title: 't' });
        }
        for (let n = 0; n < 3; n += 1) {
          const status = n < 1 ? 'closed' : 'open';
          lines.push(insert(100 + n, 2, 2, status));
          improvements.push({ id: 100 + n, application: 2, status, title: 't' });
        }
        lines.push('SELECT percent, checklist, closed FROM cycle_progress;');
        const result = pg.script(`BEGIN;\n${lines.join('\n')}\nROLLBACK;\n`);
        assert.equal(result.status, 0, result.stderr);
        const [percent, checklist, done] = result.stdout.trim().split('\n').pop().split('|').map(Number);
        const js = cycleProgress({ ...base, improvements });
        assert.equal(percent, js.percent, `${closed}/${total}: SQL ${percent} vs JS ${js.percent}`);
        assert.equal(checklist, js.checklist);
        assert.equal(done, js.closed);
      }
    }
  });

  test('an empty cycle is 0% rather than NULL', async t => {
    if (!needsPg(t)) return;
    const result = pg.script('BEGIN;\nDELETE FROM improvements;\nSELECT percent, closed, checklist FROM cycle_progress;\nDELETE FROM job_requirements;\nDELETE FROM applications;\nSELECT percent, closed, checklist, slots FROM cycle_progress;\nROLLBACK;\n');
    assert.equal(result.status, 0, result.stderr);
    const rows = result.stdout.trim().split('\n');
    assert.equal(rows[0], '0.0|0|0');
    assert.equal(rows[1], '0.0|0|0|0');
  });

  test('no column can hold an email, token, username or password', async t => {
    if (!needsPg(t)) return;
    const columns = await value("SELECT string_agg(column_name, ',') FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('fcc_certs','fcc_sections','fcc_activity','fcc_projects','applications','job_requirements','showcase_items','improvements','progress_snapshots','focus_tags')");
    assert.doesNotMatch(columns, /email|token|user|password|secret|about|location/);
  });

  test('every named query runs and returns rows where it should', async t => {
    if (!needsPg(t)) return;
    const blocks = namedBlocks(await readFile(files.queries, 'utf8'));
    assert.ok(blocks.length >= 6);
    for (const block of blocks) {
      const result = await pg.runSql(block.body);
      assert.ok(result.stdout.trim().length > 0, `${block.name} returned rows`);
    }
    const checklist = (await value(namedBlocks(await readFile(files.queries, 'utf8')).find(b => b.name === 'application-checklist').body)).split('\n');
    assert.equal(checklist.length, 7);
  });
});
