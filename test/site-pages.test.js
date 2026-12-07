import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite, renderLanding, renderSection } from '../scripts/build-site.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(root, file), 'utf8');
const json = async file => JSON.parse(await read(file));

async function loadModel() {
  const files = [
    'content/sections.json',
    'content/cert-projects.json',
    'content/certs.json',
    'content/link-allowlist.json',
    'content/i18n/en.json'
  ];
  const [master, data, certs, allowlist, en] = await Promise.all(files.map(json));
  return {
    master,
    data,
    certs,
    allowlist,
    strings: { en },
    sections: master.sections,
    projects: data.projects,
    extensions: master.extensions
  };
}

async function generatedPages() {
  const output = [];
  async function visit(folder) {
    for (const entry of await readdir(path.join(root, folder), { withFileTypes: true })) {
      const target = path.posix.join(folder, entry.name);
      if (entry.isDirectory()) await visit(target);
      else if (entry.name === 'index.html') output.push(target);
    }
  }
  await visit('site');
  return output.filter(file => /^site\/(index|extensions\/index|project-repos\/index|\d\d-[a-z-]+\/index)\.html$/.test(file)).sort();
}

async function landing(model) {
  return renderLanding({
    sections: model.sections,
    projects: model.projects,
    certs: model.certs,
    allowlist: model.allowlist,
    strings: model.strings,
    extensions: model.extensions
  });
}

async function resolveRelative(page, href) {
  const target = path.resolve(root, path.dirname(page), href);
  try {
    const info = await stat(target);
    if (info.isDirectory()) await stat(path.join(target, 'index.html'));
  } catch {
    assert.fail(`${page} has missing link target ${href}`);
  }
}

test('generated site is deterministic', async () => {
  const pages = await generatedPages();
  const before = await Promise.all(pages.map(read));
  await buildSite();
  assert.deepEqual(await Promise.all(pages.map(read)), before);
});

test('generator writes landing, fourteen sections, extensions, and project repos', async () => {
  await buildSite();
  assert.equal((await generatedPages()).length, 17);
});

test('landing sections appear in curriculum order', async () => {
  const html = await read('site/index.html');
  const positions = ['Six current certificates', 'Two ways to browse', 'The path', 'Beyond the six', 'Extensions']
    .map(heading => html.indexOf(heading));
  assert.ok(positions.every((position, index) => position >= 0 && (!index || position > positions[index - 1])));
});

test('landing contains the revised introduction', async () => {
  assert.ok((await read('site/index.html')).includes('This site demonstrates the skills I have learned'));
});

test('landing contains the accurate certificate note', async () => {
  assert.ok((await read('site/index.html')).includes('planned sections are marked as such'));
});

test('landing has six generic certificate figures with verify links', async () => {
  const html = await read('site/index.html');
  assert.equal((html.match(/<figure class="certificate">/g) ?? []).length, 6);
  assert.equal((html.match(/class="certificate-art"/g) ?? []).length, 6);
  assert.match(html, /Developer Certification/);
  const art = html.slice(html.indexOf('class="certificates"'), html.indexOf('id="built-here"'));
  assert.doesNotMatch(art, /🔥|approximately 300 hours/i);
  assert.doesNotMatch(art, /freeCodeCamp\(/);
});

test('certificate figures use the snapshot dates and section names as plain text', async () => {
  const html = await read('site/index.html');
  assert.match(html, /30 November 2026/);
  assert.match(html, /Responsive Web Design/);
  assert.match(html, /Relational Database/);
});

test('landing offers built-here and project-repos browse paths', async () => {
  const html = await read('site/index.html');
  assert.match(html, /href="#built-here"/);
  assert.match(html, /href="\.\/project-repos\/"/);
  assert.match(html, /id="built-here"/);
});

test('landing quality signal link is present and the final https link', async () => {
  const html = await read('site/index.html');
  const links = [...html.matchAll(/href="(https:[^"]+)"/g)].map(match => match[1]);
  assert.equal(links.at(-1), 'https://hub.xerj.org/contributors/MarkusIsaksson1982');
  assert.match(html, /<a href="https:\/\/hub\.xerj\.org\/contributors\/MarkusIsaksson1982">Contributor page<\/a>\)\./);
});

test('landing path list does not duplicate its number', async () => {
  assert.doesNotMatch(await read('site/index.html'), /<li>\s*\d+\.\s*<a[^>]*>\d+\./);
});

test('section page h1 retains its section number', async () => {
  assert.match(await read('site/01-responsive-web-design/index.html'), /<h1>1\. Responsive Web Design<\/h1>/);
});

test('primary status chips derive from project rows', async () => {
  const model = await loadModel();
  const html = await landing(model);
  assert.match(html, /Responsive Web Design<\/a><p>Five static pages[\s\S]*?<span class="chip">Built<\/span>/);
  assert.match(html, /JavaScript<\/a><p>Five scripts[\s\S]*?<span class="chip">Built<\/span>/);
  assert.match(html, /Python<\/a><p>Python produces[\s\S]*?<span class="chip">Built<\/span>/);
});

test('partially built primary sections get an in progress chip', async () => {
  const model = await loadModel();
  model.projects[0].showcase.status = 'planned';
  const html = await landing(model);
  assert.match(html, /Responsive Web Design<\/a><p>Five static pages[\s\S]*?<span class="chip">In progress<\/span>/);
});

test('legacy section cards show concepts under one "more coming" line', async () => {
  const html = await read('site/index.html');
  assert.ok(!html.includes('Section planned'), 'the cards carry no per-card marker');
  assert.equal((html.match(/More coming: sections 7 to 14 are planned and not built yet\./g) ?? []).length, 1);
  assert.ok(html.includes('Charts and graphs with D3'));
  assert.ok(!html.includes('Data visualization is the work of turning numbers'));
});

test('legacy section page retains its summary', async () => {
  assert.ok((await read('site/07-data-visualization/index.html')).includes('Data visualization is the work of turning numbers'));
});

test('section pages show derived primary and planned legacy chips', async () => {
  const built = await read('site/04-python/index.html');
  const legacy = await read('site/07-data-visualization/index.html');
  assert.match(built, /<p><span class="chip">Built<\/span><\/p>/);
  assert.match(legacy, /<p><span class="chip">Section planned<\/span><\/p>/);
});

test('all generated pages have landmarks and one h1', async () => {
  for (const page of await generatedPages()) {
    const html = await read(page);
    for (const landmark of ['<header', '<nav', '<main', '<footer']) assert.ok(html.includes(landmark), page);
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, page);
  }
});

test('all generated pages have a skip link and main tabindex', async () => {
  for (const page of await generatedPages()) {
    const html = await read(page);
    assert.match(html, /<a class="skip" href="#main">/);
    assert.match(html, /<main id="main" tabindex="-1">/);
  }
});

test('generated pages have no scripts except the focus filter; the owner is named only in the footer', async () => {
  for (const page of await generatedPages()) {
    const html = await read(page);
    if (page === 'site/project-repos/index.html') assert.deepEqual(html.match(/<script\b[^>]*>/gi), ['<script type="module" src="./focus.js">']);
    else assert.doesNotMatch(html, /<script\b/i);
    assert.match(html, /A showcase by Markus Isaksson.<\/footer>/);
    const names = html.match(/Markus Isaksson/g) ?? [];
    if (page === 'site/index.html') assert.equal(names.length, 13, page); // title and desc in each of six figures, plus the footer
    else assert.equal(names.length, 1, page);
  }
});

test('all fourteen numbered section folders are contiguous', async () => {
  const { master } = await loadModel();
  for (let number = 1; number <= 14; number++) {
    const section = master.sections[number - 1];
    assert.equal(section.n, number);
    await stat(path.join(root, 'site', `${String(number).padStart(2, '0')}-${section.slug}`));
  }
});

test('extension page contains every extension title', async () => {
  const model = await loadModel();
  const html = await read('site/extensions/index.html');
  for (const extension of model.extensions) assert.ok(html.includes(extension.title.en));
});

test('extension summaries render from the landing render parameter', async () => {
  const model = await loadModel();
  const html = await landing(model);
  assert.ok(html.includes('Model Context Protocol piece'));
});

test('only allowlisted external links are generated', async () => {
  const { allowlist } = await loadModel();
  for (const page of await generatedPages()) {
    const html = await read(page);
    for (const match of html.matchAll(/href="(https?:[^"]+)"/g)) {
      assert.ok(match[1].startsWith(allowlist.certPrefix) || allowlist.urls.includes(match[1]), match[1]);
    }
  }
});

test('primary tables have captions and scoped column headers', async () => {
  for (const page of (await generatedPages()).filter(file => /\/\d\d-/.test(file))) {
    const html = await read(page);
    if (!html.includes('<table>')) continue;
    assert.match(html, /<caption>/);
    assert.equal((html.match(/<th scope="col">/g) ?? []).length, 6);
  }
});

test('every data-label is non-empty', async () => {
  for (const page of await generatedPages()) {
    const html = await read(page);
    for (const match of html.matchAll(/data-label="([^"]*)"/g)) assert.ok(match[1].trim(), page);
  }
});

test('every internal relative link resolves', async () => {
  for (const page of await generatedPages()) {
    const html = await read(page);
    for (const match of html.matchAll(/(?:href|src)="(\.{1,2}\/[^"#?]*)"/g)) {
      await resolveRelative(page, match[1]);
    }
    if (page === 'site/01-responsive-web-design/index.html') {
      for (const slug of ['job-request-form', 'tool-cards', 'stock-list', 'handbook', 'open-day']) {
        await resolveRelative(page, `${slug}/`);
      }
    }
  }
});

test('section navigation has correct first and last endpoints', async () => {
  const first = await read('site/01-responsive-web-design/index.html');
  const last = await read('site/14-english-for-developers/index.html');
  assert.doesNotMatch(first, /rel="prev"/);
  assert.match(first, /rel="next" href="\.\.\/02-javascript\//);
  assert.match(last, /rel="prev" href="\.\.\/13-csharp\//);
  assert.doesNotMatch(last, /rel="next"/);
});

test('middle section has previous and next links', async () => {
  const html = await read('site/07-data-visualization/index.html');
  assert.match(html, /rel="prev" href="\.\.\/06-back-end-apis\//);
  assert.match(html, /rel="next" href="\.\.\/08-quality-assurance\//);
});

test('combinesWith links target earlier numbered sections', async () => {
  const { master } = await loadModel();
  for (const section of master.sections) {
    const html = await read(`site/${String(section.n).padStart(2, '0')}-${section.slug}/index.html`);
    for (const code of section.combinesWith) {
      const earlier = master.sections.find(item => item.code === code);
      assert.ok(earlier.n < section.n);
      assert.ok(html.includes(`href="../${String(earlier.n).padStart(2, '0')}-${earlier.slug}/"`));
    }
  }
});

test('certificate links use the configured verification prefix', async () => {
  const { allowlist } = await loadModel();
  const html = await read('site/index.html');
  const links = [...html.matchAll(/href="(https:[^"]+)"/g)].map(match => match[1]);
  assert.equal(links.filter(link => link.startsWith(allowlist.certPrefix)).length, 6);
});

test('text and href attributes escape once', async () => {
  const model = await loadModel();
  const section = structuredClone(model.sections[0]);
  section.title = '<img src=x>';
  section.combinesWith = ['JS'];
  model.sections[1].slug = 'bad" onmouseover="x';
  section.cumulative = { en: '<script>x</script>' };
  model.data.sections[0].overview = { en: '<b>x</b>' };
  const html = renderSection(section, {
    sections: model.sections,
    data: model.data,
    projects: model.projects,
    certs: model.certs,
    allowlist: model.allowlist,
    strings: model.strings
  });
  assert.ok(html.includes('&lt;img src=x&gt;'));
  assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.ok(html.includes('bad&quot; onmouseover=&quot;x'));
  assert.ok(!html.includes('&amp;lt;img'));
  assert.ok(!html.includes('&amp;lt;script'));
});

test('piece links are relative to the numbered RWD section folder', async () => {
  const html = await read('site/01-responsive-web-design/index.html');
  assert.match(html, /href="stock-list\/"/);
  assert.doesNotMatch(html, /href="01-responsive-web-design\/stock-list/);
});

test('Python code paths stay plain code text', async () => {
  const html = await read('site/04-python/index.html');
  assert.match(html, /<code>sections\/04-python\/settings_manager\.py<\/code>/);
  assert.doesNotMatch(html, /href="sections\/04-python\//);
});
