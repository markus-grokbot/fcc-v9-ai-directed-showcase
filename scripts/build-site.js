import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../src/escape.js';
import { pick, t } from '../src/i18n.js';
import { renderCertificate } from '../src/certificate.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const h = escapeHtml;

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

function shell(title, href, body, strings, home = './') {
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><link rel="stylesheet" href="${href}">${styles}</head><body><a class="skip" href="#main">${tr(strings, 'skip')}</a><header><nav aria-label="${tr(strings, 'navigation')}"><a href="${home}">${tr(strings, 'home')}</a></nav></header><main id="main" tabindex="-1">${body}</main><footer>${tr(strings, 'footer')}</footer></body></html>\n`;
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
export function renderLanding({ sections, projects, certs, allowlist, strings, extensions = [] }) {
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
    return `<article class="card"><h3>${titleLink(section)}</h3><ul>${concepts}</ul>${sectionStatus(section, projects, strings)}</article>`;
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
<section><h2>${tr(strings, 'certHeading')}</h2><ul class="certificates">${certsHtml}</ul><p>${tr(strings, 'certNote')}</p></section>
<section><h2>${tr(strings, 'browseHeading')}</h2><p>${tr(strings, 'browseIntro')}</p><div class="paths"><article class="card"><h3><a href="#built-here">${tr(strings, 'builtHere')}</a></h3><p>${tr(strings, 'builtHereNote')}</p></article><article class="card"><h3><a href="./project-repos/">${tr(strings, 'projectRepos')}</a></h3><p>${tr(strings, 'projectReposNote')}</p></article></div></section>
<section id="built-here"><h2>${tr(strings, 'pathHeading')}</h2><ol>${pathHtml}</ol></section>
<section><h2>${tr(strings, 'beyondHeading')}</h2><p>${tr(strings, 'beyondIntro')}</p><div class="cards">${beyondHtml}</div></section>
<section><h2>${tr(strings, 'extHeading')}</h2><p>${tr(strings, 'extIntro')}</p>${extensionsHtml}<p><a href="./extensions/">${tr(strings, 'allExtensions')}</a></p></section>
<p>${signalHtml}</p>`;
  return shell('Full-stack showcase', './styles/tokens.css', body, strings);
}

// Render one primary or legacy curriculum section with its content and navigation.
export function renderSection(section, { sections, data, projects, certs, allowlist, strings }) {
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
  } else {
    const concepts = section.concepts.map(concept => `<li>${val(concept)}</li>`).join('');
    body += `<p>${val(section.summary)}</p>
<h2>${tr(strings, 'covers')}</h2><ul>${concepts}</ul>
<h2>${tr(strings, 'major')}</h2><p>${val(section.majorBeyondSix)}</p>
<h2>${tr(strings, 'plannedPiece')}</h2><p>${val(section.cumulative)}</p>
<h2>${tr(strings, 'buildsOn')}</h2><p>${linksFor(section.combinesWith, sections, '../')}</p>
<p>${sectionStatus(section, projects, strings)}</p>`;
  }
  body += nav(section, sections, strings);
  return shell(`${section.n}. ${val(section.title)}`, '../styles/tokens.css', body, strings, '../');
}

// Render the extension index and its links to the curriculum sections.
export function renderExtensions({ sections, strings }) {
  const rows = sections.extensions.map(extension => {
    const attached = linksFor(extension.attachesTo, sections.sections, '../');
    return `<article class="card"><h2>${val(extension.title)}</h2><p>${tr(strings, 'attaches')}: ${attached}</p><p>${status(extension.status, strings)}</p><p>${val(extension.note)}</p></article>`;
  }).join('');
  const body = `<p><a href="../">${tr(strings, 'back')}</a></p>
<h1>${tr(strings, 'extHeading')}</h1><div class="cards">${rows}</div><p>${tr(strings, 'howAdd')}</p>`;
  return shell('Extensions', '../styles/tokens.css', body, strings, '../');
}

// Render the application-pack repositories, grouped in curriculum study order (D-44).
export function renderProjectRepos({ sections, repos, allowlist, strings }) {
  const groups = sections.map(section => {
    const items = repos.filter(repo => repo.section === section.code);
    if (!items.length) return '';
    const articles = items.map(repo => {
      if (!allowlist.urls.includes(repo.url)) throw Error(`Repo URL is not allowlisted: ${repo.url}`);
      return `<article class="repo card"><h3><a href="${h(repo.url)}">${h(repo.title)}</a></h3><p>${val(repo.description)}</p><p class="meta">${repo.stack.map(item => h(item)).join(', ')}</p></article>`;
    }).join('');
    return `<section><h2>${h(String(section.n))}. ${val(section.title)}</h2>${articles}</section>`;
  }).join('');
  const body = `<p><a href="../">${tr(strings, 'back')}</a></p>
<h1>${tr(strings, 'projectRepos')}</h1>
<p>${tr(strings, 'projectReposLead')}</p>
<div class="repo-groups">${groups}</div>`;
  return shell('Project repos', '../styles/tokens.css', body, strings, '../');
}

export async function buildSite() {
  const read = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
  const files = [
    'content/sections.json',
    'content/cert-projects.json',
    'content/certs.json',
    'content/link-allowlist.json',
    'content/i18n/en.json',
    'content/project-repos.json'
  ];
  const [master, data, certs, allowlist, en, projectRepos] = await Promise.all(files.map(read));
  const strings = { en };
  const model = {
    sections: master.sections,
    projects: data.projects,
    certs,
    allowlist,
    strings,
    extensions: master.extensions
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
    renderProjectRepos({ sections: master.sections, repos: projectRepos.repos, allowlist, strings })
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildSite();
