// Derive the committed, anonymised freeCodeCamp progress extract (content/fcc-extract.json).
//
// Reads, and never copies beyond what is listed under "keeps":
//   - the private fCC data export: only completedChallenges[].id/completedDate and the is*Cert flags
//   - a checkout of the freeCodeCamp curriculum (structure/blocks and structure/superblocks) at the pinned commit
//   - sources/cert-status-*.json (public certificate dates)
// Keeps: certificate flags and dates, per-section completed/total counts, first/last completion day,
//        completions per month, and the titles and days of certification projects.
// Drops: every identifier, email, token, name, profile text, challenge ids, solutions and timestamps
//        finer than a day.
//
// Usage: node scripts/derive-fcc-extract.js --dump <export.json> --curriculum <freeCodeCamp/curriculum>
//          [--cert-status sources/cert-status-2026-12-07.json] [--out content/fcc-extract.json] [--check]
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIME_ZONE = 'Europe/Stockholm';

// Study order of the showcase (sources/fcc/study-order.json) with display titles.
export const SECTIONS = [
  ['responsive-web-design-v9', 'Responsive Web Design (v9)'],
  ['javascript-v9', 'JavaScript (v9)'],
  ['front-end-development-libraries-v9', 'Front End Development Libraries (v9)'],
  ['python-v9', 'Python (v9)'],
  ['relational-databases-v9', 'Relational Databases (v9)'],
  ['back-end-development-and-apis-v9', 'Back End Development and APIs (v9)'],
  ['full-stack-developer-v9', 'Certified Full Stack Developer (v9)'],
  ['data-visualization', 'Data Visualization'],
  ['quality-assurance', 'Quality Assurance'],
  ['scientific-computing-with-python', 'Scientific Computing with Python'],
  ['data-analysis-with-python', 'Data Analysis with Python'],
  ['information-security', 'Information Security'],
  ['machine-learning-with-python', 'Machine Learning with Python'],
  ['college-algebra-with-python', 'College Algebra with Python'],
  ['foundational-c-sharp-with-microsoft', 'Foundational C# with Microsoft'],
  ['a2-english-for-developers', 'A2 English for Developers'],
  ['b1-english-for-developers', 'B1 English for Developers']
];

// certs.json id -> flag name in the export.
export const CERT_FLAGS = {
  'responsive-web-design-v9': 'isRespWebDesignCertV9',
  'javascript-v9': 'isJavascriptCertV9',
  'front-end-development-libraries-v9': 'isFrontEndLibsCertV9',
  'python-v9': 'isPythonCertV9',
  'relational-databases-v9': 'isRelationalDatabaseCertV9',
  'back-end-development-and-apis-v9': 'isBackEndDevApisCertV9',
  'full-stack-developer-v9': 'isFullStackDeveloperCertV9',
  'responsive-web-design': 'isRespWebDesignCert',
  'javascript-algorithms-and-data-structures': 'isJsAlgoDataStructCert',
  'javascript-algorithms-and-data-structures-v8': 'isJsAlgoDataStructCertV8',
  'front-end-development-libraries': 'isFrontEndLibsCert',
  'data-visualization': 'is2018DataVisCert',
  'relational-database-v8': 'isRelationalDatabaseCertV8',
  'back-end-development-and-apis': 'isApisMicroservicesCert',
  'quality-assurance-v7': 'isQaCertV7',
  'information-security-and-quality-assurance': 'isInfosecQaCert',
  'scientific-computing-with-python-v7': 'isSciCompPyCertV7',
  'data-analysis-with-python-v7': 'isDataAnalysisPyCertV7',
  'information-security-v7': 'isInfosecCertV7',
  'machine-learning-with-python-v7': 'isMachineLearningPyCertV7',
  'college-algebra-with-python-v8': 'isCollegeAlgebraPyCertV8',
  'full-stack': 'isFullStackCert',
  'foundational-c-sharp-with-microsoft': 'isFoundationalCSharpCertV8',
  'a2-english-for-developers': 'isA2EnglishCert',
  'b1-english-for-developers': 'isB1EnglishCert'
};

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

// Calendar day (YYYY-MM-DD) in Europe/Stockholm for a millisecond timestamp.
export function dayOf(ms) {
  if (!Number.isFinite(ms)) throw Error('A completion date in the export is not a number'); // never echo export values
  return dayFormat.format(new Date(ms));
}

// Blocks of a superblock, in order, each flagged when it sits in a certification-project module
// or is a "...-projects" / "build-...-project" block (the older certificates).
export function blocksOf(superblock) {
  const out = [];
  const visit = (node, inProject) => {
    if (Array.isArray(node)) { for (const item of node) visit(item, inProject); return; }
    if (!node || typeof node !== 'object') return;
    const project = inProject || node.moduleType === 'cert-project';
    if (Array.isArray(node.blocks)) {
      for (const name of node.blocks) if (typeof name === 'string') out.push({ name, project: project || (!name.startsWith('learn-') && /-projects$/.test(name)) || /^build-.+-project$/.test(name) });
    }
    for (const [key, value] of Object.entries(node)) if (key !== 'blocks') visit(value, project);
  };
  visit(superblock, false);
  return out;
}

// Pure derivation. dump = { completedChallenges, ...flags }, curriculum = { superblocks: {slug: json}, blocks: {name: json} }.
export function deriveExtract({ dump, curriculum, certs, commit, exportDate }) {
  const done = new Map();
  for (const entry of dump.completedChallenges ?? []) {
    if (typeof entry?.id !== 'string') continue;
    const day = dayOf(entry.completedDate);
    const previous = done.get(entry.id);
    if (!previous || day < previous) done.set(entry.id, day);
  }
  const certRows = certs.map(cert => {
    const flag = CERT_FLAGS[cert.id];
    if (!flag) throw Error(`No export flag known for certificate ${cert.id}`);
    const earned = dump[flag] === true;
    if (earned !== Boolean(cert.earned)) throw Error(`Certificate ${cert.id}: export says ${earned}, certs.json says ${Boolean(cert.earned)}`);
    return { id: cert.id, title: cert.title, track: cert.track, earned, date: earned ? cert.date : null };
  });
  const seenGlobal = new Set();
  const sections = SECTIONS.map(([slug, title]) => {
    const superblock = curriculum.superblocks[slug];
    if (!superblock) throw Error(`Curriculum has no superblock ${slug}`);
    const ids = new Set();
    const projectIds = new Set();
    const projects = [];
    const byMonth = {};
    const days = [];
    let total = 0;
    const listed = blocksOf(superblock);
    for (const block of listed) {
      const data = curriculum.blocks[block.name];
      if (!data) throw Error(`Curriculum has no block ${block.name} (superblock ${slug})`);
      if (block.project) for (const challenge of data.challengeOrder ?? []) projectIds.add(challenge.id);
    }
    for (const block of listed) {
      const data = curriculum.blocks[block.name];
      for (const challenge of data.challengeOrder ?? []) {
        if (ids.has(challenge.id)) continue;
        ids.add(challenge.id);
        total += 1;
        const day = done.get(challenge.id);
        if (!day) continue;
        days.push(day);
        byMonth[day.slice(0, 7)] = (byMonth[day.slice(0, 7)] ?? 0) + 1;
        if (projectIds.has(challenge.id)) projects.push({ title: challenge.title, date: day });
      }
    }
    for (const id of ids) if (done.has(id)) seenGlobal.add(id);
    days.sort();
    projects.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    return {
      slug,
      title,
      total,
      completed: days.length,
      firstDay: days[0] ?? null,
      lastDay: days[days.length - 1] ?? null,
      byMonth: Object.fromEntries(Object.entries(byMonth).sort()),
      projects
    };
  });
  return {
    note: 'Derived by scripts/derive-fcc-extract.js from a private freeCodeCamp export and the public curriculum structure. Counts, certificate dates and project titles only: no identifiers, no email, no challenge ids, no solutions. Days are Europe/Stockholm calendar days. Sections can share challenges, so section counts add up to more than the distinct total under totals. A date is the first day the account completed that challenge: certificate versions share challenges, so a section can show days older than its own certificate.',
    exportDate,
    curriculumCommit: commit,
    totals: {
      completedChallenges: done.size,
      matchedInShowcaseSections: seenGlobal.size,
      otherCurriculum: done.size - seenGlobal.size
    },
    certs: certRows,
    sections
  };
}

async function readJson(file) { return JSON.parse(await readFile(file, 'utf8')); }

// The private export is parsed with a fixed error message so no part of it can end up in a log.
async function readPrivateJson(file) {
  const text = await readFile(file, 'utf8');
  try { return JSON.parse(text); } catch { throw Error('The export is not valid JSON'); }
}

async function loadCurriculum(dir) {
  const superblocks = {};
  for (const [slug] of SECTIONS) superblocks[slug] = await readJson(path.join(dir, 'structure/superblocks', `${slug}.json`));
  const blocks = {};
  const blockDir = path.join(dir, 'structure/blocks');
  for (const file of await readdir(blockDir)) {
    if (!file.endsWith('.json')) continue;
    const block = await readJson(path.join(blockDir, file));
    blocks[file.slice(0, -5)] = { challengeOrder: (block.challengeOrder ?? []).map(({ id, title }) => ({ id, title })) };
  }
  return { superblocks, blocks };
}

function option(args, name, fallback) {
  const at = args.indexOf(name);
  return at === -1 ? fallback : args[at + 1];
}

export async function main(args) {
  const dumpPath = option(args, '--dump', process.env.FCC_DUMP);
  const curriculumDir = option(args, '--curriculum', process.env.FCC_CURRICULUM);
  if (!dumpPath || !curriculumDir) throw Error('Usage: derive-fcc-extract.js --dump <export.json> --curriculum <freeCodeCamp/curriculum> [--out file] [--check]');
  const out = path.resolve(root, option(args, '--out', 'content/fcc-extract.json'));
  const certs = await readJson(path.join(root, 'content/certs.json'));
  const raw = await readPrivateJson(dumpPath);
  // Reduce the export to the fields this script is allowed to read before doing anything else.
  const dump = { completedChallenges: (raw.completedChallenges ?? []).map(({ id, completedDate }) => ({ id, completedDate })) };
  for (const flag of Object.values(CERT_FLAGS)) dump[flag] = raw[flag] === true;
  const status = await readJson(path.join(root, option(args, '--cert-status', 'sources/cert-status-2026-12-07.json')));
  const commit = (await readFile(path.join(root, 'sources/fcc/SOURCE.md'), 'utf8')).match(/Commit: ([0-9a-f]{40})/)?.[1];
  const exportDate = option(args, '--export-date', path.basename(dumpPath).match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? status.probed.slice(0, 10));
  const extract = deriveExtract({ dump, curriculum: await loadCurriculum(curriculumDir), certs, commit, exportDate });
  const text = `${JSON.stringify(extract, null, 1)}\n`;
  if (args.includes('--check')) {
    const current = await readFile(out, 'utf8').catch(() => '');
    if (current !== text) { console.error(`${path.relative(root, out)} would change`); return 1; }
    console.log(`${path.relative(root, out)} is up to date`);
    return 0;
  }
  await writeFile(out, text);
  console.log(`wrote ${path.relative(root, out)}: ${extract.totals.completedChallenges} challenges, ${extract.sections.length} sections, ${extract.certs.filter(c => c.earned).length} certificates`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
