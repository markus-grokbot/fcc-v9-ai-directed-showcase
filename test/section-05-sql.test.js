import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = new URL('..', import.meta.url).pathname;
const section = join(root, 'sections/05-relational-databases');
const workshopJsonPath = join(root, 'site/data/workshop.json');
const seedPath = join(section, 'seed.sql');
const scriptPath = join(section, 'make_seed.py');
const sqlFiles = {
  workshop: join(section, 'workshop.sql'),
  catalogue: join(section, 'catalogue.sql'),
  jobLog: join(section, 'job_log.sql'),
  bookings: join(section, 'bookings.sql'),
  cleanup: join(section, 'cleanup.sql'),
  scoring: join(section, 'scoring_game.sql'),
};

const CREW_ROLES = ['crew lead', 'bench hand', 'finisher'];
const BENCH_IDS = [1, 2];
const JOB_MATERIALS = [
  ['shelf', 'Pine board', 4],
  ['shelf', 'Brass screw', 1],
  ['frame', 'Pine board', 2],
  ['frame', 'Oak strip', 1],
  ['frame', 'Linseed oil', 1],
];
const BOOKINGS = [
  [1, '2026-03-02', 1, 'shelf'],
  [1, '2026-03-02', 3, 'frame'],
  [2, '2026-03-02', 2, 'shelf'],
];
const VALID_UNITS = new Set(['metre', 'sheet', 'box', 'tin', 'litre', 'pack', 'block']);
const SKIP_PG = 'PostgreSQL server binaries (initdb, pg_ctl, postgres, psql) not found under /usr/lib/postgresql/*/bin';

const findBinary = name => {
  const result = spawnSync('sh', ['-c', `printf '%s\\n' /usr/lib/postgresql/*/bin/${name}`], { encoding: 'utf8' });
  return result.stdout.split('\n').find(file => file.endsWith(`/${name}`) && !file.includes('*'));
};

const sqlQuote = value => `'${String(value).replaceAll("'", "''")}'`;

const namedBlocks = text => text.split(/^-- name: /m).slice(1).map(block => {
  const breakAt = block.indexOf('\n');
  const name = (breakAt === -1 ? block : block.slice(0, breakAt)).trim();
  const body = (breakAt === -1 ? '' : block.slice(breakAt + 1)).trim();
  return { name, body };
});

const statementCount = body => {
  const stripped = body
    .replace(/\$[A-Za-z0-9_]*\$[\s\S]*?\$[A-Za-z0-9_]*\$/g, '')
    .replace(/'(?:''|[^'])*'/g, "''")
    .replace(/--.*$/gm, '');
  return (stripped.match(/;/g) || []).length;
};

const rowsOf = stdout => stdout.trim().split('\n').filter(Boolean).map(row => row.split('|'));

let pg = null;

function needsPg(t) {
  if (!pg) {
    t.skip(SKIP_PG);
    return false;
  }
  return true;
}

describe('section 05 relational databases', { concurrency: false }, () => {
  before(async () => {
    const initdb = findBinary('initdb');
    const pgCtl = findBinary('pg_ctl');
    const postgres = findBinary('postgres');
    const psql = findBinary('psql');
    if (!initdb || !pgCtl || !postgres || !psql) return;
    const dir = await mkdtemp(join(tmpdir(), 'showcase-s5-'));
    const env = { ...process.env, PGHOST: dir, PGPORT: '54331', PGUSER: 'showcase', PGDATABASE: 'postgres' };
    const psqlArgs = database => ['-h', dir, '-p', '54331', '-U', 'showcase', '-d', database, '-v', 'ON_ERROR_STOP=1', '-X', '-q', '-A', '-t', '-F', '|'];
    const runSql = (sql, database = 'postgres') => run(psql, [...psqlArgs(database), '-c', sql], { env });
    const runFile = (file, database = 'postgres') => run(psql, [...psqlArgs(database), '-f', file], { env });
    const syncSql = (sql, database = 'postgres') => spawnSync(psql, [...psqlArgs(database), '-c', sql], { env, encoding: 'utf8' });
    try {
      await chmod(dir, 0o777);
      await run(initdb, ['-A', 'trust', '-U', 'showcase', '--no-sync', '--locale=C', '-E', 'UTF8', dir]);
      await run(pgCtl, ['-D', dir, '-l', join(dir, 'server.log'), '-o', `-k ${dir} -c listen_addresses='' -p 54331`, '-w', 'start']);
      await runFile(sqlFiles.workshop);
      await runFile(seedPath);
      pg = { dir, env, pgCtl, runSql, runFile, syncSql };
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

  test('make_seed.py --check matches seed.sql', () => {
    const result = spawnSync('python3', [scriptPath, '--check'], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  });

  test('make_seed.py --check exits 1 when the seed file drifts', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'seed-drift-'));
    const output = join(dir, 'seed.sql');
    try {
      const wrote = spawnSync('python3', [scriptPath, '--output', output], { encoding: 'utf8' });
      assert.equal(wrote.status, 0, wrote.stderr);
      const fresh = await readFile(output, 'utf8');
      await writeFile(output, `${fresh}INSERT INTO crew (role) VALUES ('extra');\n`);
      const drifted = spawnSync('python3', [scriptPath, '--check', '--output', output], { encoding: 'utf8' });
      assert.equal(drifted.status, 1);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('seed.sql has one insert per material, tool, and job with the same values', async () => {
    const data = JSON.parse(await readFile(workshopJsonPath, 'utf8'));
    const seed = await readFile(seedPath, 'utf8');
    const lines = seed.trim().split('\n');
    assert.ok(lines.every(line => line.startsWith('INSERT INTO ')));
    const materials = lines.filter(line => line.startsWith('INSERT INTO materials '));
    const tools = lines.filter(line => line.startsWith('INSERT INTO tools '));
    const jobs = lines.filter(line => line.startsWith('INSERT INTO jobs '));
    assert.equal(materials.length, data.materials.length);
    assert.equal(tools.length, data.tools.length);
    assert.equal(jobs.length, data.jobs.length);
    data.materials.forEach((row, index) => {
      assert.equal(
        materials[index],
        `INSERT INTO materials (id, name, unit, quantity) VALUES (${index + 1}, ${sqlQuote(row.name)}, ${sqlQuote(row.unit)}, ${row.quantity});`,
      );
    });
    data.tools.forEach((row, index) => {
      assert.equal(
        tools[index],
        `INSERT INTO tools (name, use, rank) VALUES (${sqlQuote(row.name)}, ${sqlQuote(row.use)}, ${sqlQuote(row.rank)});`,
      );
    });
    data.jobs.forEach((row, index) => {
      assert.equal(
        jobs[index],
        `INSERT INTO jobs (id, name, start_time, minutes) VALUES (${index + 1}, ${sqlQuote(row.name)}, ${sqlQuote(row.start)}, ${row.minutes});`,
      );
    });
    assert.deepEqual(
      lines.filter(line => line.startsWith('INSERT INTO crew ')),
      CREW_ROLES.map(role => `INSERT INTO crew (role) VALUES (${sqlQuote(role)});`),
    );
    assert.deepEqual(
      lines.filter(line => line.startsWith('INSERT INTO benches ')),
      BENCH_IDS.map(id => `INSERT INTO benches (id) VALUES (${id});`),
    );
  });

  test('quotes in JSON values are escaped and two renders match', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'seed-quote-'));
    const input = join(dir, 'shop.json');
    const first = join(dir, 'a.sql');
    const second = join(dir, 'b.sql');
    const payload = {
      materials: [{ name: "O'Brien board", unit: 'metre', quantity: 2, status: 'in stock' }],
      tools: [{ name: 'Saw', use: "Cuts a board's end.", rank: 'A' }],
      jobs: [{ name: "shelf's edge", start: '10:15 AM', minutes: 15, end: '10:30 AM' }],
    };
    try {
      await writeFile(input, JSON.stringify(payload));
      const wrote = spawnSync('python3', [scriptPath, '--input', input, '--output', first], { encoding: 'utf8' });
      assert.equal(wrote.status, 0, wrote.stderr);
      const again = spawnSync('python3', [scriptPath, '--input', input, '--output', second], { encoding: 'utf8' });
      assert.equal(again.status, 0, again.stderr);
      const sql = await readFile(first, 'utf8');
      assert.equal(sql, await readFile(second, 'utf8'));
      assert.match(sql, /'O''Brien board'/);
      assert.match(sql, /'Cuts a board''s end\.'/);
      assert.match(sql, /'shelf''s edge'/);
      assert.equal(sql.includes("'O'Brien"), false);
      const fromDefault = spawnSync('python3', [scriptPath, '--output', join(dir, 'default.sql')], { encoding: 'utf8' });
      assert.equal(fromDefault.status, 0, fromDefault.stderr);
      assert.equal(await readFile(join(dir, 'default.sql'), 'utf8'), await readFile(seedPath, 'utf8'));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('query files start with a header and each named block is one statement', async () => {
    const texts = await Promise.all(Object.values(sqlFiles).map(async file => [file, await readFile(file, 'utf8')]));
    for (const [file, text] of texts) {
      assert.equal(text.includes('http'), false, file);
      assert.equal(text.startsWith('-- '), true, file);
      assert.equal(text.startsWith('-- name:'), false, file);
      const blocks = namedBlocks(text);
      const names = blocks.map(block => block.name);
      assert.equal(new Set(names).size, names.length, file);
      for (const block of blocks) {
        assert.ok(block.name.length > 0, file);
        assert.equal(block.body.endsWith(';'), true, `${file} ${block.name}`);
        assert.equal(statementCount(block.body), 1, `${file} ${block.name}`);
      }
    }
    const queryFiles = texts.filter(([file]) => !file.endsWith('workshop.sql'));
    for (const [file, text] of queryFiles) assert.ok(namedBlocks(text).length >= 1, file);
    const sectionFiles = ['workshop.sql', 'seed.sql', 'catalogue.sql', 'job_log.sql', 'bookings.sql', 'cleanup.sql', 'scoring_game.sql', 'make_seed.py', 'README.md'];
    for (const name of sectionFiles) {
      const body = await readFile(join(section, name), 'utf8');
      assert.equal(body.includes('http'), false, name);
    }
  });

  test('loaded rows match the workshop JSON and the documented constants', async t => {
    if (!needsPg(t)) return;
    const data = JSON.parse(await readFile(workshopJsonPath, 'utf8'));
    const materials = rowsOf((await pg.runSql('SELECT name, unit, quantity::text FROM materials ORDER BY id')).stdout);
    assert.deepEqual(materials, data.materials.map(row => [row.name, row.unit, String(row.quantity)]));
    const tools = rowsOf((await pg.runSql('SELECT name, use, rank FROM tools ORDER BY name')).stdout);
    assert.deepEqual(tools, data.tools.map(row => [row.name, row.use, row.rank]).sort((a, b) => a[0].localeCompare(b[0])));
    const jobs = rowsOf((await pg.runSql('SELECT name, start_time, minutes::text FROM jobs ORDER BY id')).stdout);
    assert.deepEqual(jobs, data.jobs.map(row => [row.name, row.start, String(row.minutes)]));
    const crew = rowsOf((await pg.runSql('SELECT role FROM crew ORDER BY role')).stdout);
    assert.deepEqual(crew, [...CREW_ROLES].sort().map(role => [role]));
    const benches = rowsOf((await pg.runSql('SELECT id::text FROM benches ORDER BY id')).stdout);
    assert.deepEqual(benches, BENCH_IDS.map(id => [String(id)]));
    const counts = Object.fromEntries(rowsOf((await pg.runSql("SELECT 'materials', COUNT(*) FROM materials UNION ALL SELECT 'tools', COUNT(*) FROM tools UNION ALL SELECT 'jobs', COUNT(*) FROM jobs")).stdout));
    assert.equal(counts.materials, String(data.materials.length));
    assert.equal(counts.tools, String(data.tools.length));
    assert.equal(counts.jobs, String(data.jobs.length));
  });

  test('catalogue table-columns lists the schema columns', async t => {
    if (!needsPg(t)) return;
    const expected = [
      ['benches', 'id', 'integer'],
      ['bookings', 'bench_id', 'integer'],
      ['bookings', 'day', 'date'],
      ['bookings', 'slot', 'integer'],
      ['bookings', 'job_id', 'integer'],
      ['crew', 'role', 'text'],
      ['games', 'id', 'integer'],
      ['games', 'secret', 'integer'],
      ['guesses', 'id', 'integer'],
      ['guesses', 'game_id', 'integer'],
      ['guesses', 'guess', 'integer'],
      ['job_materials', 'job_id', 'integer'],
      ['job_materials', 'material_id', 'integer'],
      ['job_materials', 'units', 'integer'],
      ['jobs', 'id', 'integer'],
      ['jobs', 'name', 'text'],
      ['jobs', 'start_time', 'text'],
      ['jobs', 'minutes', 'integer'],
      ['materials', 'id', 'integer'],
      ['materials', 'name', 'text'],
      ['materials', 'unit', 'text'],
      ['materials', 'quantity', 'integer'],
      ['tools', 'name', 'text'],
      ['tools', 'use', 'text'],
      ['tools', 'rank', 'text'],
    ];
    const { body } = namedBlocks(await readFile(sqlFiles.catalogue, 'utf8')).find(block => block.name === 'table-columns');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
  });

  test('catalogue row-counts follow the JSON and the documented constants', async t => {
    if (!needsPg(t)) return;
    const data = JSON.parse(await readFile(workshopJsonPath, 'utf8'));
    const expected = [
      ['benches', String(BENCH_IDS.length)],
      ['bookings', String(BOOKINGS.length)],
      ['crew', String(CREW_ROLES.length)],
      ['games', '0'],
      ['guesses', '0'],
      ['job_materials', String(JOB_MATERIALS.length)],
      ['jobs', String(data.jobs.length)],
      ['materials', String(data.materials.length)],
      ['tools', String(data.tools.length)],
    ];
    const { body } = namedBlocks(await readFile(sqlFiles.catalogue, 'utf8')).find(block => block.name === 'row-counts');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
  });

  test('catalogue foreign-keys lists every declared relationship', async t => {
    if (!needsPg(t)) return;
    const expected = [
      ['bookings_bench_fkey', 'bookings', 'bench_id', 'benches'],
      ['bookings_job_fkey', 'bookings', 'job_id', 'jobs'],
      ['guesses_game_fkey', 'guesses', 'game_id', 'games'],
      ['job_materials_job_fkey', 'job_materials', 'job_id', 'jobs'],
      ['job_materials_material_fkey', 'job_materials', 'material_id', 'materials'],
    ];
    const { body } = namedBlocks(await readFile(sqlFiles.catalogue, 'utf8')).find(block => block.name === 'foreign-keys');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
  });

  test('every catalogue table has a comment', async t => {
    if (!needsPg(t)) return;
    const commented = rowsOf((await pg.runSql(`
      SELECT c.relname
      FROM pg_class AS c
      JOIN pg_namespace AS n ON n.oid = c.relnamespace
      JOIN pg_description AS d ON d.objoid = c.oid AND d.objsubid = 0
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY c.relname
    `)).stdout);
    assert.deepEqual(commented, [
      ['benches'], ['bookings'], ['crew'], ['games'], ['guesses'],
      ['job_materials'], ['jobs'], ['materials'], ['tools'],
    ]);
  });

  test('job-material-lines join jobs to materials', async t => {
    if (!needsPg(t)) return;
    const data = JSON.parse(await readFile(workshopJsonPath, 'utf8'));
    const names = new Set(data.materials.map(row => row.name));
    for (const [, material] of JOB_MATERIALS) assert.equal(names.has(material), true);
    const expected = JOB_MATERIALS
      .map(([job, material, units]) => [job, material, String(units)])
      .sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    const { body } = namedBlocks(await readFile(sqlFiles.jobLog, 'utf8')).find(block => block.name === 'job-material-lines');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
  });

  test('units-per-job groups the documented links and keeps a zero', async t => {
    if (!needsPg(t)) return;
    const data = JSON.parse(await readFile(workshopJsonPath, 'utf8'));
    const totals = new Map(data.jobs.map(job => [job.name, 0]));
    for (const [job, , units] of JOB_MATERIALS) totals.set(job, totals.get(job) + units);
    const expected = [...totals.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, units]) => [name, String(units)]);
    const { body } = namedBlocks(await readFile(sqlFiles.jobLog, 'utf8')).find(block => block.name === 'units-per-job');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
  });

  test('jobs-without-materials is the left join of jobs that have no links', async t => {
    if (!needsPg(t)) return;
    const data = JSON.parse(await readFile(workshopJsonPath, 'utf8'));
    const linked = new Set(JOB_MATERIALS.map(([job]) => job));
    const expected = data.jobs.map(job => job.name).filter(name => !linked.has(name)).sort().map(name => [name]);
    const { body } = namedBlocks(await readFile(sqlFiles.jobLog, 'utf8')).find(block => block.name === 'jobs-without-materials');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
    assert.deepEqual(expected, [['stool']]);
  });

  test('materials-on-many-jobs uses HAVING for shared stock', async t => {
    if (!needsPg(t)) return;
    const counts = new Map();
    for (const [, material] of JOB_MATERIALS) counts.set(material, (counts.get(material) ?? 0) + 1);
    const expected = [...counts.entries()]
      .filter(([, count]) => count > 1)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => [name, String(count)]);
    const { body } = namedBlocks(await readFile(sqlFiles.jobLog, 'utf8')).find(block => block.name === 'materials-on-many-jobs');
    assert.deepEqual(rowsOf((await pg.runSql(body)).stdout), expected);
    assert.deepEqual(expected, [['Pine board', '2']]);
  });

  test('booking queries report conflicts and free slots from the constants', async t => {
    if (!needsPg(t)) return;
    const blocks = Object.fromEntries(namedBlocks(await readFile(sqlFiles.bookings, 'utf8')).map(block => [block.name, block.body]));
    assert.deepEqual(rowsOf((await pg.runSql(blocks['booking-conflicts'])).stdout), []);
    assert.deepEqual(rowsOf((await pg.runSql(blocks['slot-is-taken'])).stdout), [['t']]);
    const takenJob = BOOKINGS.find(([bench, day, slot]) => bench === 1 && day === '2026-03-02' && slot === 1)[3];
    assert.deepEqual(rowsOf((await pg.runSql(blocks['taken-slot-job'])).stdout), [[takenJob]]);
    const taken = new Set(BOOKINGS.filter(([bench, day]) => bench === 1 && day === '2026-03-02').map(([, , slot]) => slot));
    const free = [];
    for (let slot = 1; slot <= 8; slot += 1) if (!taken.has(slot)) free.push([String(slot)]);
    assert.deepEqual(rowsOf((await pg.runSql(blocks['free-slots'])).stdout), free);
  });

  test('a negative material quantity is rejected', async t => {
    if (!needsPg(t)) return;
    const result = pg.syncSql("INSERT INTO materials (id, name, unit, quantity) VALUES (99, 'Bad board', 'metre', -1)");
    assert.notEqual(result.status, 0);
  });

  test('a duplicate bench day slot is rejected', async t => {
    if (!needsPg(t)) return;
    const result = pg.syncSql("INSERT INTO bookings (bench_id, day, slot, job_id) VALUES (1, DATE '2026-03-02', 1, 3)");
    assert.notEqual(result.status, 0);
  });

  test('a booking for an unknown job is rejected', async t => {
    if (!needsPg(t)) return;
    const result = pg.syncSql("INSERT INTO bookings (bench_id, day, slot, job_id) VALUES (1, DATE '2026-03-03', 4, 99)");
    assert.notEqual(result.status, 0);
  });

  test('a material link with 0 units is rejected', async t => {
    if (!needsPg(t)) return;
    const result = pg.syncSql('INSERT INTO job_materials (job_id, material_id, units) VALUES (2, 1, 0)');
    assert.notEqual(result.status, 0);
  });

  test('cleanup fixes every staged unit inside one transaction', async t => {
    if (!needsPg(t)) return;
    const text = await readFile(sqlFiles.cleanup, 'utf8');
    assert.match(text, /\bBEGIN\b/);
    assert.match(text, /\bCOMMIT\b/);
    assert.match(text, /\bCASE\b/);
    assert.match(text, /\btrim\b/);
    assert.match(text, /\blower\b/);
    const output = await pg.runFile(sqlFiles.cleanup);
    const staged = rowsOf(output.stdout);
    assert.deepEqual(staged, [
      ['Birch ply', 'sheet'],
      ['Brass screw', 'box'],
      ['Linseed oil', 'litre'],
      ['Oak strip', 'metre'],
      ['Pine board', 'metre'],
    ]);
    assert.ok(staged.every(([, unit]) => VALID_UNITS.has(unit)));
    const persisted = rowsOf((await pg.runSql('SELECT name, unit FROM materials_import ORDER BY name')).stdout);
    assert.deepEqual(persisted, staged);
  });

  test('a failing cleanup variant rolls the staging table back', async t => {
    if (!needsPg(t)) return;
    const blocks = namedBlocks(await readFile(sqlFiles.cleanup, 'utf8'));
    const variant = `${blocks.filter(block => block.name !== 'commit-cleanup').map(block => block.body).join('\n')}\nSELECT 1/0;\n`;
    const dir = await mkdtemp(join(tmpdir(), 'cleanup-fail-'));
    const file = join(dir, 'fail.sql');
    try {
      await writeFile(file, variant);
      await pg.runSql('CREATE DATABASE cleanup_probe');
      const failed = spawnSync(findBinary('psql'), ['-h', pg.dir, '-p', '54331', '-U', 'showcase', '-d', 'cleanup_probe', '-v', 'ON_ERROR_STOP=1', '-X', '-q', '-f', file], { env: pg.env, encoding: 'utf8' });
      assert.notEqual(failed.status, 0);
      const left = await pg.runSql("SELECT to_regclass('public.materials_import')", 'cleanup_probe');
      assert.equal(left.stdout.trim(), '');
    } finally {
      await pg.runSql('DROP DATABASE IF EXISTS cleanup_probe');
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('play_guess answers a fixed secret, rejects 0 and 101, and counts guesses', async t => {
    if (!needsPg(t)) return;
    await pg.runFile(sqlFiles.scoring);
    const secret = 42;
    await pg.runSql(`INSERT INTO games (id, secret) VALUES (7, ${secret})`);
    await pg.runSql('INSERT INTO games (id, secret) VALUES (8, 10)');
    assert.equal((await pg.runSql('SELECT play_guess(7, 10)')).stdout.trim(), 'higher');
    assert.equal((await pg.runSql('SELECT play_guess(7, 80)')).stdout.trim(), 'lower');
    assert.equal((await pg.runSql('SELECT play_guess(7, 42)')).stdout.trim(), 'correct');
    assert.equal((await pg.runSql('SELECT play_guess(8, 4)')).stdout.trim(), 'higher');
    assert.notEqual(pg.syncSql('SELECT play_guess(7, 50)').status, 0, 'a finished game accepts no more guesses');
    assert.equal((await pg.runSql('SELECT COUNT(*) FROM guesses WHERE game_id = 7')).stdout.trim(), '3');
    const tooLow = pg.syncSql('SELECT play_guess(7, 0)');
    const tooHigh = pg.syncSql('SELECT play_guess(7, 101)');
    assert.notEqual(tooLow.status, 0);
    assert.notEqual(tooHigh.status, 0);
    assert.equal((await pg.runSql('SELECT COUNT(*) FROM guesses WHERE game_id = 7')).stdout.trim(), '3');
    assert.deepEqual(rowsOf((await pg.runSql('SELECT game_id::text, guess_count::text FROM best_scores')).stdout), [['7', '3']]);
  });
});
