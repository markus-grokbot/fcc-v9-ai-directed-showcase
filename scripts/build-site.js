import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../src/escape.js';
import { pick, t } from '../src/i18n.js';
import { renderCertificate } from '../src/certificate.js';
import { cycleProgress } from '../src/progress.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const h = escapeHtml;

// Where GitHub Pages serves this site; the 404 page needs it because Pages serves it unchanged at any depth.
const PAGES_PREFIX = '/fcc-v9-ai-directed-showcase/';

const styles = `<style>
* { box-sizing: border-box; }
body { margin: 0; background: var(--color-bg); color: var(--color-text); font: var(--type-base)/1.6 var(--font-sans); }
a { color: var(--color-green); }
a:hover { color: var(--color-cyan); }
:focus-visible { outline: 3px solid var(--color-amber); outline-offset: 3px; }
.skip { position: absolute; left: -9999px; top: var(--space-2); background: var(--color-panel); padding: var(--space-2); }
.skip:focus { left: var(--space-2); z-index: 2; }
header, main, footer { width: min(76rem, calc(100% - 2rem)); margin-inline: auto; }
header { padding-block: var(--space-4); border-bottom: 1px solid var(--color-line); }
main { padding-block: var(--space-8); }
footer { padding-block: var(--space-4); border-top: 1px solid var(--color-line); }
h1, h2, h3 { line-height: 1.2; }
h1 { font-size: var(--type-2xl); }
h2 { font-size: var(--type-xl); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: var(--space-4); }
.card { background: var(--color-panel); border: 1px solid var(--color-line); border-radius: var(--radius-md); padding: var(--space-4); }
.chips { display: flex; flex-wrap: wrap; gap: var(--space-2); padding: 0; list-style: none; }
.chip { display: inline-block; border: 1px solid var(--color-line-strong); border-radius: var(--radius-sm); padding: 0 var(--space-2); font: var(--type-sm)/1.7 var(--font-mono); }
.meta { color: var(--color-muted); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
caption { text-align: left; padding: var(--space-2); color: var(--color-text); }
th, td { text-align: left; vertical-align: top; border: 1px solid var(--color-line-strong); padding: var(--space-3); }
th { background: var(--color-bg-raise); }
code { font-family: var(--font-mono); overflow-wrap: anywhere; }
.adaptation { color: var(--color-text); }
nav.pager { display: flex; justify-content: space-between; margin-top: var(--space-8); }
@media (max-width: 47.999rem) {
  table, tbody, tr, td { display: block; width: 100%; }
  thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  th { border: 0; }
  tr { margin-block: var(--space-4); border: 1px solid var(--color-line-strong); }
  td { border: 0; border-bottom: 1px solid var(--color-line); }
  td::before { content: attr(data-label); display: block; color: var(--color-muted); font: var(--type-sm) var(--font-mono); margin-bottom: var(--space-1); }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
.certificates { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: var(--space-6); padding: 0; list-style: none; }
.certificate { margin: 0; display: grid; gap: var(--space-3); }
.certificate-art { width: 100%; height: auto; display: block; }
.certificate figcaption { font-size: var(--type-sm); color: var(--color-muted); overflow-wrap: anywhere; }
.paths { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: var(--space-4); margin-block: var(--space-4); }
.repo-groups { display: grid; gap: var(--space-8); }
.repo { margin: 0; }
.quick { display: grid; gap: var(--space-3); margin-block: var(--space-4); }
.quick dt { font-weight: 700; }
.quick dd { margin: 0; }
.focus-tags { display: flex; flex-wrap: wrap; gap: var(--space-2); padding: 0; list-style: none; }
.focus-tags a[aria-current] { color: var(--color-bg); background: var(--color-green); border-radius: var(--radius-sm); padding: 0 var(--space-2); text-decoration: none; }
.focus-bar { border: 1px solid var(--color-green); border-radius: var(--radius-md); padding: var(--space-3); margin-block: var(--space-4); }
.checklist { padding: 0; list-style: none; display: grid; gap: var(--space-2); }
.checklist li { display: flex; flex-wrap: wrap; gap: var(--space-2); align-items: baseline; }
.figure { font-size: var(--type-xl); font-weight: 700; margin: 0; }
progress { accent-color: var(--color-green); width: min(24rem, 100%); }
</style>`;

const tr = (strings, key) => h(t(strings, `site.${key}`, 'en'));
const val = value => h(typeof value === 'string' ? value : (pick(value, 'en') ?? ''));
const byCode = (sections, code) => sections.find(section => section.code === code);

function status(value, strings) {
  const key = value === 'built' ? 'built' : value === 'slot' ? 'slot' : 'planned';
  return `<span class="chip">${tr(strings, key)}</span>`;
}

function sectionStatus(section, projects, strings) {
  if (section.kind === 'legacy') {
    return `<span class="chip">${tr(strings, 'sectionPlanned')}</span>`;
  }
  const rows = projects.filter(project => project.section === section.code);
  const built = rows.filter(project => project.showcase.status === 'built').length;
  const label = built === rows.length && rows.length ? 'built' : built ? 'inProgress' : 'planned';
  return `<span class="chip">${tr(strings, label)}</span>`;
}

function shell(title, href, body, strings, home = './', description = '', scripts = '') {
  const summary = description || tr(strings, 'description');
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,"><meta name="description" content="${summary}"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><link rel="stylesheet" href="${href}">${styles}</head><body><a class="skip" href="#main">${tr(strings, 'skip')}</a><header><nav aria-label="${tr(strings, 'navigation')}"><a href="${home}">${tr(strings, 'home')}</a></nav></header><main id="main" tabindex="-1">${body}</main><footer>${tr(strings, 'footer')}</footer>${scripts}</body></html>\n`;
}

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));

// The public progress display: derived only, from content/progress.json (same rule as the cycle_progress view).
export function renderProgress(progress, strings, prefix = './') {
  if (!progress) return '';
  const result = cycleProgress(progress);
  const withLists = result.shares.filter(share => share.checklist > 0);
  const waiting = result.shares.filter(share => share.checklist === 0).length;
  const lists = withLists.map(share => {
    const items = share.items.map(item => `<li><span class="chip">${tr(strings, `progress.${item.status}`)}</span> <span>${h(item.title)}</span></li>`).join('');
    return `<h3>${fill(tr(strings, 'progressChecklist'), { slot: share.slot })}</h3><ul class="checklist">${items}</ul>`;
  }).join('');
  const summary = fill(tr(strings, 'progressSummary'), { closed: result.closed, checklist: result.checklist, slots: result.slots, waiting });
  const percent = result.percent.toFixed(1);
  return `<section id="progress" aria-labelledby="progress-heading"><h2 id="progress-heading">${tr(strings, 'progressHeading')}</h2>
<p>${tr(strings, 'progressLead')}</p>
<p class="figure">${percent}%</p>
<progress max="100" value="${percent}" aria-label="${tr(strings, 'progressLabel')}">${percent}%</progress>
<p>${summary}</p>${lists}
<p class="meta">${tr(strings, 'progressSource')} <a href="${prefix}05-relational-databases/">${tr(strings, 'progressSourceLink')}</a></p></section>`;
}

function certStatus(cert, allowlist, strings) {
  const label = cert?.earned ? tr(strings, 'earned') : tr(strings, 'pending');
  const date = cert?.date ? ` ${h(cert.date)}` : '';
  const url = cert?.id ? `${allowlist.certPrefix}${cert.id}` : '';
  const content = `${label}${date} — ${tr(strings, 'verify')}`;
  if (cert?.earned && url.startsWith(allowlist.certPrefix)) {
    return `<a class="meta" href="${h(url)}">${content}</a>`;
  }
  return `<span class="meta">${content}</span>`;
}

function certTitle(section) {
  return typeof section.title === 'string' ? section.title : (pick(section.title, 'en') ?? '');
}

function certificateFigure(section, cert, allowlist, strings) {
  const url = `${allowlist.certPrefix}${cert.id}`;
  if (!url.startsWith(allowlist.certPrefix)) throw Error(`Certificate URL is not allowed: ${url}`);
  const art = renderCertificate({ holder: 'Markus Isaksson', section: certTitle(section), date: cert.date, id: cert.id });
  const label = `${tr(strings, 'verify')} ${h(certTitle(section))}`;
  return `<figure class="certificate">${art}<figcaption><p>${tr(strings, 'certGeneric')}</p><p><a href="${h(url)}">${label}</a> <span aria-hidden="true">${h(url)}</span></p></figcaption></figure>`;
}

function titleLink(section, prefix = './') {
  return `<a href="${prefix}${String(section.n).padStart(2, '0')}-${h(section.slug)}/">${val(section.title)}</a>`;
}

function linksFor(codes, sections, prefix) {
  return codes.map(code => {
    const section = byCode(sections, code);
    if (!section) throw Error(`Unknown section code ${code}`);
    return `<a href="${prefix}${String(section.n).padStart(2, '0')}-${h(section.slug)}/">${val(section.title)}</a>`;
  }).join(', ');
}

function nav(section, all, strings) {
  const index = all.findIndex(item => item.code === section.code);
  const previous = all[index - 1];
  const next = all[index + 1];
  const previousLink = previous
    ? `<a rel="prev" href="../${String(previous.n).padStart(2, '0')}-${h(previous.slug)}/">← ${val(previous.title)}</a>`
    : '<span></span>';
  const nextLink = next
    ? `<a rel="next" href="../${String(next.n).padStart(2, '0')}-${h(next.slug)}/">${val(next.title)} →</a>`
    : '';
  return `<nav class="pager" aria-label="${tr(strings, 'prevNext')}">${previousLink}${nextLink}</nav>`;
}

function projectRow(project, strings) {
  const ground = (project.codeGround ?? []).map(item => `<li>${h(item)}</li>`).join('');
  const page = project.showcase.page ? project.showcase.page.replace(/^[^/]+\//, '') : '';
  const piece = project.showcase.page
    ? `<a href="${h(page)}"><strong>${val(project.showcase.title)}</strong></a>`
    : `<strong>${val(project.showcase.title)}</strong>`;
  const pathHtml = project.showcase.path ? `<br><code>${h(project.showcase.path)}</code>` : '';
  const dataLabels = ['colFcc', 'colPiece', 'colGround', 'colWhy', 'colAdapt', 'colStatus'];
  const cells = [
    val(project.fcc.title),
    `${piece}${pathHtml}`,
    `<ul>${ground}</ul>`,
    val(project.relevance),
    `<strong>${h(project.adaptation.level)}</strong>: ${val(project.adaptation.note)}`,
    status(project.showcase.status, strings)
  ];
  return `<tr>${cells.map((cell, index) => `<td data-label="${tr(strings, dataLabels[index])}">${cell}</td>`).join('')}</tr>`;
}

// Render the landing page from the supplied sections, projects, certificates, and extensions.
export function renderLanding({ sections, projects, certs, allowlist, strings, extensions = [], progress = null }) {
  const primary = sections.filter(section => section.kind === 'primary');
  const legacy = sections.filter(section => section.kind === 'legacy');
  const certsHtml = primary.map(section => {
    const cert = certs.find(item => item.id === section.cert);
    if (!cert?.earned || !cert.date) throw Error(`Landing needs an earned dated certificate for ${section.code}`);
    return `<li>${certificateFigure(section, cert, allowlist, strings)}</li>`;
  }).join('');
  const pathHtml = primary.map(section => {
    const combines = section.combinesWith.length
      ? ` · ${tr(strings, 'buildsOn')}: ${linksFor(section.combinesWith, sections, './')}`
      : '';
    return `<li>${titleLink(section)}<p>${val(section.cumulative)}</p><p>${sectionStatus(section, projects, strings)}${combines}</p></li>`;
  }).join('');
  const beyondHtml = legacy.map(section => {
    const concepts = section.concepts.slice(0, 4).map(concept => `<li>${val(concept)}</li>`).join('');
    return `<article class="card"><h3>${titleLink(section)}</h3><ul>${concepts}</ul></article>`;
  }).join('');
  const extensionsHtml = extensions.map(extension =>
    `<p><strong>${val(extension.title)}</strong> ${status(extension.status, strings)} — ${val(extension.note)}</p>`
  ).join('');
  const signalUrl = 'https://hub.xerj.org/contributors/MarkusIsaksson1982';
  if (!allowlist.urls.includes(signalUrl)) throw Error('Quality signal URL is not allowlisted');
  const signalHtml = tr(strings, 'signal').replace(
    '[[link]]',
    `<a href="${h(signalUrl)}">${tr(strings, 'contributor')}</a>`
  );
  const body = `<h1>${tr(strings, 'heading')}</h1>
<p>${tr(strings, 'intro1')}</p>
<p>${tr(strings, 'intro2')}</p>
<dl class="quick"><div><dt>${tr(strings, 'quickWhatTitle')}</dt><dd>${tr(strings, 'quickWhat')}</dd></div><div><dt>${tr(strings, 'quickOrgTitle')}</dt><dd>${tr(strings, 'quickOrg')}</dd></div><div><dt>${tr(strings, 'quickRunTitle')}</dt><dd>${tr(strings, 'quickRun')}</dd></div><div><dt>${tr(strings, 'quickTestsTitle')}</dt><dd><a href="${h(allowlist.workflowUrl)}">${tr(strings, 'quickTests')}</a></dd></div></dl>
<section><h2>${tr(strings, 'certHeading')}</h2><ul class="certificates">${certsHtml}</ul><p>${tr(strings, 'certNote')}</p></section>
<section><h2>${tr(strings, 'browseHeading')}</h2><p>${tr(strings, 'browseIntro')}</p><div class="paths"><article class="card"><h3><a href="#built-here">${tr(strings, 'builtHere')}</a></h3><p>${tr(strings, 'builtHereNote')}</p></article><article class="card"><h3><a href="./project-repos/">${tr(strings, 'projectRepos')}</a></h3><p>${tr(strings, 'projectReposNote')}</p></article></div></section>
<section id="built-here"><h2>${tr(strings, 'pathHeading')}</h2><ol>${pathHtml}</ol></section>
${renderProgress(progress, strings)}
<section><h2>${tr(strings, 'beyondHeading')}</h2><p>${tr(strings, 'beyondIntro')}</p><div class="cards">${beyondHtml}</div><p class="meta">${tr(strings, 'moreComing')}</p></section>
<section><h2>${tr(strings, 'extHeading')}</h2><p>${tr(strings, 'extIntro')}</p>${extensionsHtml}<p><a href="./extensions/">${tr(strings, 'allExtensions')}</a></p></section>
<p>${signalHtml}</p>`;
  return shell('Full-stack showcase', './styles/tokens.css', body, strings);
}

// Section 5 extra: the progress-tracking database and the progress display it feeds.
function progressDatabase(strings, progress) {
  const files = ['progress.sql', 'progress_seed.sql', 'make_progress_seed.py', 'progress_queries.sql']
    .map(file => `<li><code>sections/05-relational-databases/${file}</code></li>`).join('');
  const tables = ['fcc_certs', 'fcc_sections', 'fcc_activity', 'fcc_projects', 'applications', 'job_requirements', 'showcase_items', 'improvements', 'progress_snapshots']
    .map(name => `<li class="chip"><code>${name}</code></li>`).join('');
  return `<h2>${tr(strings, 'progressDbHeading')}</h2><p>${tr(strings, 'progressDbIntro')}</p><p>${tr(strings, 'progressDbRule')}</p>
<h3>${tr(strings, 'progressDbTables')}</h3><ul class="chips">${tables}</ul>
<h3>${tr(strings, 'progressDbFiles')}</h3><ul>${files}</ul>
<p>${tr(strings, 'progressDbLoad')} <code>psql -f workshop.sql -f seed.sql -f progress.sql -f progress_seed.sql</code></p>
${renderProgress(progress, strings, '../')}`;
}

// Render one primary or legacy curriculum section with its content and navigation.
export function renderSection(section, { sections, data, projects, certs, allowlist, strings, progress = null }) {
  const base = data.sections.find(item => item.code === section.code);
  const cert = certs.find(item => item.id === section.cert);
  let body = `<p><a href="../">${tr(strings, 'back')}</a></p>
<h1>${h(section.n)}. ${val(section.title)}</h1>
<p>${certStatus(cert, allowlist, strings)}</p>
<p>${sectionStatus(section, projects, strings)}</p>`;

  if (section.kind === 'primary') {
    const rows = projects.filter(project => project.section === section.code);
    const combinations = section.combinesWith.length
      ? `<p>${tr(strings, 'buildsOn')}: ${linksFor(section.combinesWith, sections, '../')}</p>`
      : '';
    const tableHead = ['colFcc', 'colPiece', 'colGround', 'colWhy', 'colAdapt', 'colStatus']
      .map(key => `<th scope="col">${tr(strings, key)}</th>`).join('');
    const overlap = rows.filter(project => project.overlap);
    const overlapHtml = overlap.length
      ? `<h2>${tr(strings, 'overlap')}</h2><ul>${overlap.map(project => `<li><strong>${val(project.showcase.title)}</strong>: ${val(project.overlap)}</li>`).join('')}</ul>`
      : '';
    body += `<p>${val(base.overview)}</p>
<p>${val(base.generalRelevance)}</p>
<p>${val(base.coherence)}</p>
<h2>${tr(strings, 'howCombines')}</h2>
<p>${val(section.cumulative)}</p>
${combinations}
<p class="adaptation">${tr(strings, 'legend')}</p>
<div class="table-wrap"><table><caption>${tr(strings, 'caption')}</caption><thead><tr>${tableHead}</tr></thead><tbody>${rows.map(project => projectRow(project, strings)).join('')}</tbody></table></div>
${overlapHtml}`;
    if (section.code === 'RDB') body += progressDatabase(strings, progress);
  } else {
    const concepts = section.concepts.map(concept => `<li>${val(concept)}</li>`).join('');
    body += `<p>${val(section.summary)}</p>
<h2>${tr(strings, 'covers')}</h2><ul>${concepts}</ul>
<h2>${tr(strings, 'major')}</h2><p>${val(section.majorBeyondSix)}</p>
<h2>${tr(strings, 'plannedPiece')}</h2><p>${val(section.cumulative)}</p>
<h2>${tr(strings, 'buildsOn')}</h2><p>${linksFor(section.combinesWith, sections, '../')}</p>`;
  }
  body += nav(section, sections, strings);
  const description = section.kind === 'primary' ? val(base.overview) : val(section.summary);
  return shell(`${section.n}. ${val(section.title)}`, '../styles/tokens.css', body, strings, '../', description);
}

// Render the extension index and its links to the curriculum sections.
export function renderExtensions({ sections, strings }) {
  const rows = sections.extensions.map(extension => {
    const attached = linksFor(extension.attachesTo, sections.sections, '../');
    return `<article class="card"><h2>${val(extension.title)}</h2><p>${tr(strings, 'attaches')}: ${attached}</p><p>${status(extension.status, strings)}</p><p>${val(extension.note)}</p></article>`;
  }).join('');
  const body = `<p><a href="../">${tr(strings, 'back')}</a></p>
<h1>${tr(strings, 'extHeading')}</h1><div class="cards">${rows}</div><p>${tr(strings, 'howAdd')}</p>`;
  return shell('Extensions', '../styles/tokens.css', body, strings, '../', tr(strings, 'extIntro'));
}

// Render the application-pack repositories, grouped in curriculum study order (D-44), with focus filters (D-45).
export function renderProjectRepos({ sections, repos, allowlist, strings, certs = [], tags = [], gaps = [] }) {
  const sectionCodes = new Set(sections.map(section => section.code));
  for (const repo of repos) if (!sectionCodes.has(repo.section)) throw Error(`Unknown section ${repo.section} for ${repo.id}`);
  const groups = sections.map(section => {
    const items = repos.filter(repo => repo.section === section.code);
    const gap = gaps.find(item => item.section === section.code);
    if (!items.length && !gap) return '';
    const articles = items.map(repo => {
      if (!allowlist.urls.includes(repo.url)) throw Error(`Repo URL is not allowlisted: ${repo.url}`);
      const stack = repo.stack.map(item => h(item.toLowerCase())).join(' ');
      return `<article class="repo card" data-repo data-section="${h(section.code)}" data-stack="${stack}"><h3><a href="${h(repo.url)}">${h(repo.title)}</a></h3><p>${val(repo.description)}</p><p class="meta">${repo.stack.map(item => h(item)).join(', ')}</p></article>`;
    }).join('');
    const gapHtml = !items.length && gap ? `<p class="meta">${val(gap.note)}</p>` : '';
    return `<section data-group="${h(section.code)}"><h2>${h(String(section.n))}. ${val(section.title)}</h2>${gapHtml}${articles}</section>`;
  }).join('');
  const tagLinks = tags.map(tag => `<li><a href="?focus=${h(tag.tag)}" data-focus-tag="${h(tag.tag)}" data-stack="${tag.stack.map(item => h(item.toLowerCase())).join(' ')}" data-sections="${tag.sections.map(item => h(item)).join(' ')}">${h(tag.label)}</a></li>`).join('');
  const certItems = sections.filter(section => section.kind === 'primary').map(section => {
    const cert = certs.find(item => item.id === section.cert);
    if (!cert?.earned) return '';
    const url = `${allowlist.certPrefix}${cert.id}`;
    return `<li data-cert-section="${h(section.code)}" hidden><a href="${h(url)}">${tr(strings, 'verify')} ${h(certTitle(section))}</a> <span class="meta">${tr(strings, 'earned')} ${h(cert.date)}</span></li>`;
  }).join('');
  const focusHtml = tags.length ? `<nav aria-labelledby="focus-heading"><h2 id="focus-heading">${tr(strings, 'focusHeading')}</h2><p>${tr(strings, 'focusIntro')}</p><ul class="focus-tags">${tagLinks}</ul></nav>
<div id="focus-bar" class="focus-bar" role="status" hidden><p id="focus-message"></p><p><a href="./">${tr(strings, 'focusAll')}</a></p></div>
<section id="focus-certs" hidden><h2>${tr(strings, 'focusCerts')}</h2><ul>${certItems}</ul></section>` : '';
  const body = `<p><a href="../">${tr(strings, 'back')}</a></p>
<h1>${tr(strings, 'projectRepos')}</h1>
<p>${tr(strings, 'projectReposLead')}</p>
${focusHtml}
<div class="repo-groups">${groups}</div>`;
  return shell('Project repos', '../styles/tokens.css', body, strings, '../', tr(strings, 'projectReposNote'), tags.length ? '<script type="module" src="./focus.js"></script>' : '');
}

// The 404 page. GitHub Pages serves it unchanged at any path depth, so relative URLs cannot work:
// the tokens are inlined and the one link to the start page is corrected by a few lines of script.
export function render404({ tokensCss, strings }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="icon" href="data:,">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${tr(strings, 'notFoundDescription')}">
<title>${tr(strings, 'notFoundTitle')}</title>
<style>
${tokensCss.trim()}
body { margin: 0; background: var(--color-bg); color: var(--color-text); font-family: var(--font-sans); font-size: var(--type-base); line-height: 1.6; }
main { max-width: 40rem; margin: 0 auto; padding: var(--space-8) var(--space-4); }
a { color: var(--color-green); }
:focus-visible { outline: 3px solid var(--color-amber); outline-offset: 3px; }
</style>
</head>
<body>
<main id="main" tabindex="-1">
<h1>${tr(strings, 'notFoundTitle')}</h1>
<p>${tr(strings, 'notFoundBody')} <a id="home" href="./">${tr(strings, 'notFoundHome')}</a>.</p>
</main>
<script>
(function () {
  var prefix = ${JSON.stringify(PAGES_PREFIX)};
  var base = location.pathname.indexOf(prefix) === 0 ? prefix : '/';
  document.getElementById('home').setAttribute('href', base);
}());
</script>
</body>
</html>
`;
}

export async function buildSite() {
  const read = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
  const files = [
    'content/sections.json',
    'content/cert-projects.json',
    'content/certs.json',
    'content/link-allowlist.json',
    'content/i18n/en.json',
    'content/project-repos.json',
    'content/progress.json',
    'content/focus-tags.json'
  ];
  const [master, data, certs, allowlist, en, projectRepos, progress, focusTags] = await Promise.all(files.map(read));
  const strings = { en };
  const model = {
    sections: master.sections,
    projects: data.projects,
    certs,
    allowlist,
    strings,
    extensions: master.extensions,
    progress
  };
  await mkdir(path.join(root, 'site'), { recursive: true });
  await writeFile(path.join(root, 'site/index.html'), renderLanding(model));
  for (const section of master.sections) {
    const folder = `${String(section.n).padStart(2, '0')}-${section.slug}`;
    const directory = path.join(root, 'site', folder);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'index.html'), renderSection(section, { ...model, data }));
  }
  const extensionSections = { sections: master.sections, extensions: master.extensions };
  await mkdir(path.join(root, 'site/extensions'), { recursive: true });
  await writeFile(
    path.join(root, 'site/extensions/index.html'),
    renderExtensions({ sections: extensionSections, strings })
  );
  await mkdir(path.join(root, 'site/project-repos'), { recursive: true });
  await writeFile(
    path.join(root, 'site/project-repos/index.html'),
    renderProjectRepos({ sections: master.sections, repos: projectRepos.repos, allowlist, strings, certs, tags: focusTags.tags, gaps: projectRepos.gaps ?? [] })
  );
  const tokensCss = await readFile(path.join(root, 'site/styles/tokens.css'), 'utf8');
  await writeFile(path.join(root, 'site/404.html'), render404({ tokensCss, strings }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildSite();
