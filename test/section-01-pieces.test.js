import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const section = path.join(root, 'site', '01-responsive-web-design')
const cssPath = path.join(section, 'workshop.css')

const pages = [
  'job-request-form',
  'tool-cards',
  'stock-list',
  'handbook',
  'open-day',
]

const pagePath = (slug) => path.join(section, slug, 'index.html')

function read(file) {
  return fs.readFileSync(file, 'utf8')
}

function lineCount(text) {
  const lines = text.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  return lines.length
}

const htmlBySlug = Object.fromEntries(pages.map((slug) => [slug, read(pagePath(slug))]))
const css = read(cssPath)

test('structure: doctype, language, meta, title, skip link, landmarks, one h1, stylesheets', () => {
  for (const slug of pages) {
    const html = htmlBySlug[slug]
    assert.match(html, /^<!doctype html>/i, slug)
    assert.match(html, /<html\s+lang="en">/, slug)
    assert.match(html, /<meta\s+charset="utf-8">/i, slug)
    assert.match(html, /<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1">/, slug)
    assert.match(html, /<title>[^<]+<\/title>/, slug)
    assert.equal((html.match(/<h1\b/g) || []).length, 1, slug)
    assert.match(html, /<a\b[^>]*href="#main"[^>]*>/, slug)
    assert.match(html, /<header\b/, slug)
    assert.match(html, /<nav\b/, slug)
    assert.match(html, /<main\b[^>]*id="main"[^>]*tabindex="-1"/, slug)
    assert.match(html, /<footer\b/, slug)
    const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).filter((link) => /rel="stylesheet"/.test(link))
    assert.ok(links.length >= 2, slug)
    assert.match(links[0], /href="\.\.\/\.\.\/styles\/tokens\.css"/, slug)
    assert.match(links[1], /href="\.\.\/workshop\.css"/, slug)
  }
})

test('heading order never jumps by more than one level', () => {
  for (const slug of pages) {
    const levels = [...htmlBySlug[slug].matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]))
    assert.equal(levels[0], 1, slug)
    for (let i = 1; i < levels.length; i += 1) {
      assert.ok(levels[i] <= levels[i - 1] + 1, `${slug} h${levels[i - 1]} to h${levels[i]}`)
    }
  }
})

test('tokens-only CSS: no hex, rgb, hsl, or named colours', () => {
  const sources = [
    ['workshop.css', css],
    ...pages.map((slug) => [slug, htmlBySlug[slug]]),
  ]
  for (const [name, text] of sources) {
    assert.doesNotMatch(text, /#[0-9a-fA-F]{3,8}\b/, name)
    assert.doesNotMatch(text, /\b(?:rgb|hsl)a?\(/i, name)
    assert.doesNotMatch(text, /style\s*=/, name)
    assert.doesNotMatch(text, /<style\b/i, name)
    assert.doesNotMatch(
      text,
      /:\s*(red|blue|white|black|gray|grey|orange|yellow|purple|pink|brown|transparent|currentcolor)\b/i,
      name,
    )
  }
  const colorValues = [...css.matchAll(/(?<![\w-])color\s*:\s*([^;]+)/g)].map((m) => m[1].trim())
  assert.ok(colorValues.length > 0)
  for (const value of colorValues) {
    assert.match(value, /^var\(--color-(text|muted)\)$/, value)
  }
})

test('media queries use only 48rem and 72rem', () => {
  const queries = css.match(/@media[^{]*/g) || []
  assert.ok(queries.some((q) => /min-width:\s*48rem/.test(q)))
  assert.ok(queries.some((q) => /min-width:\s*72rem/.test(q)))
  const rems = queries.join(' ').match(/\d*\.?\d+rem/g) || []
  for (const rem of rems) assert.ok(rem === '48rem' || rem === '72rem', rem)
})

test('responsive layout helpers: grid, flex, clamp, focus, motion, targets', () => {
  assert.match(css, /display\s*:\s*grid/)
  assert.match(css, /display\s*:\s*flex/)
  assert.match(css, /nav,\s*\n\.choice\s*\{[^}]*display:\s*flex[^}]*gap:\s*var\(--space-/)
  assert.match(css, /clamp\(/)
  assert.match(css, /:focus-visible/)
  assert.match(css, /2\.75rem/)
  assert.match(css, /overflow-x\s*:\s*auto/)
  assert.match(css, /transition\s*:/)
  assert.match(css, /prefers-reduced-motion/)
  assert.doesNotMatch(css, /font-size\s*:\s*[^;]*px/)
  assert.match(css, /tr\[data-status="low"\]/)
  assert.match(css, /\.card::before/)
  assert.match(css, /:hover/)
  assert.match(css, /:focus-within/)
})

test('form controls have labels, groups, hints, and static actions', () => {
  const formPages = ['job-request-form', 'open-day']
  for (const slug of formPages) {
    const html = htmlBySlug[slug]
    assert.match(html, /<form\b[^>]*action="#"/, slug)
    assert.match(html, /<form\b[^>]*method="get"/, slug)
    const labels = [...html.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/gi)].map((m) => m[0])
    const fors = new Set([...html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/gi)].map((m) => m[1]))
    const controls = [...html.matchAll(/<(input|select|textarea)\b[^>]*>/gi)].map((m) => m[0])
    assert.ok(controls.length > 0, slug)
    for (const control of controls) {
      const id = /id="([^"]+)"/.exec(control)?.[1]
      const wrapped = labels.some((label) => label.includes(control))
      const viaFor = id && fors.has(id)
      assert.ok(wrapped || viaFor, `${slug} ${control}`)
    }
    for (const hint of html.matchAll(/aria-describedby="([^"]+)"/g)) {
      for (const id of hint[1].split(/\s+/)) {
        assert.match(html, new RegExp(`id="${id}"`), slug)
      }
    }
  }
  const job = htmlBySlug['job-request-form']
  assert.match(job, /type="text"/)
  assert.match(job, /type="email"/)
  assert.match(job, /type="number"/)
  assert.match(job, /type="date"/)
  assert.match(job, /<select\b/)
  assert.match(job, /type="radio"/)
  assert.match(job, /type="checkbox"/)
  assert.match(job, /<textarea\b/)
  assert.match(job, /type="submit"|<button\b[^>]*type="submit"/)
  assert.match(job, /required/)
  assert.match(job, /\bmin="/)
  assert.match(job, /\bmax="/)
  assert.match(job, /\bpattern=/)
  assert.match(job, /\bminlength=/)
  assert.match(job, /aria-describedby="/)
  const typed = [...job.matchAll(/<input\b[^>]*>/g)].map((match) => match[0])
  for (const input of typed) {
    const type = /type="([^"]+)"/.exec(input)?.[1]
    if (type === 'text' || type === 'email' || type === 'number') {
      assert.match(input, /placeholder="[^"]+"/, input)
    }
  }
  assert.ok((job.match(/<fieldset\b/g) || []).length >= 2)
  assert.ok((job.match(/<legend\b/g) || []).length >= 2)
  assert.match(job, /nothing is sent/i)
  const open = htmlBySlug['open-day']
  assert.match(open, /type="email"/)
  assert.match(open, /type="submit"|<button\b[^>]*type="submit"/)
})

test('stock table has caption, scoped headers, and text status', () => {
  const html = htmlBySlug['stock-list']
  assert.match(html, /<caption>[^<]+<\/caption>/)
  assert.match(html, /<th\b[^>]*scope="col"/)
  assert.match(html, /<th\b[^>]*scope="row"/)
  assert.match(html, /class="table-wrap"/)
  for (const status of ['in stock', 'low', 'out']) {
    assert.match(html, new RegExp(`data-status="${status}"`))
    assert.match(html, new RegExp(`>\\s*[^<]*${status}`))
  }
  assert.equal((html.match(/<tr\b[^>]*data-status=/g) || []).length, 8)
  assert.match(html, /[✓!×]/)
  const rows = [...html.matchAll(/<tr\b[^>]*data-status="([^"]+)"[^>]*>[\s\S]*?<\/tr>/g)]
  assert.equal(rows.length, 8)
  const classFor = { 'in stock': 'in-stock', low: 'low', out: 'out' }
  let low = 0
  let out = 0
  for (const row of rows) {
    const status = row[1]
    if (status === 'low') low += 1
    if (status === 'out') out += 1
    assert.match(row[0], new RegExp(`class="${classFor[status]}"`))
    assert.match(row[0], /<span class="status">[^<]*<\/span>/)
    assert.match(row[0], new RegExp(status))
    assert.match(row[0], /<span class="level level-[123]" aria-hidden="true">(?:<span><\/span>){3}<\/span>/)
  }
  assert.equal(low, 3)
  assert.equal(out, 2)
  assert.match(html, /Three are low and two are out/)
  assert.match(css, /\[class\*="level-"\]/)
})

test('tool cards: eight tools, marks, and ranks', () => {
  const html = htmlBySlug['tool-cards']
  for (const name of ['Saw', 'Sander', 'Drill', 'Plane', 'Chisel', 'Clamp', 'Vise', 'Lathe']) {
    assert.match(html, new RegExp(`<h2>\\s*${name}\\s*</h2>`))
  }
  assert.equal((html.match(/class="card"/g) || []).length, 8)
  assert.equal((html.match(/data-rank="/g) || []).length, 8)
  assert.equal((html.match(/<svg\b/g) || []).length, 8)
  assert.equal((html.match(/class="left"/g) || []).length, 8)
  assert.equal((html.match(/class="middle"/g) || []).length, 8)
  assert.equal((html.match(/class="right"/g) || []).length, 8)
  assert.doesNotMatch(html, /tabindex="0"/)
  assert.match(html, /Bores holes for fixings\./)
  assert.match(html, /Pares waste from a joint\./)
  assert.equal((html.match(/aria-hidden="true">[♠♣♥♦]/g) || []).length, 16)
  assert.match(css, /\.card\s*\{[^}]*justify-content:\s*space-between/)
  assert.match(css, /\.left\s*\{[^}]*align-self:\s*flex-start/)
  assert.match(css, /\.middle\s*\{[^}]*flex-direction:\s*column/)
  assert.match(css, /\.middle\s*\{[^}]*align-items:\s*center/)
  assert.match(css, /\.right\s*\{[^}]*align-self:\s*flex-end/)
  assert.match(css, /\.right\s*\{[^}]*rotate\(180deg\)/)
  assert.match(css, /\.card-grid\s*\{[^}]*display:\s*flex/)
  assert.match(css, /\.card-grid\s*\{[^}]*flex-wrap:\s*wrap/)
  assert.match(css, /\.card-grid\s*\{[^}]*justify-content:\s*center/)
  assert.match(css, /\.card-grid\s*\{[^}]*gap:\s*var\(--space-/)
  assert.doesNotMatch(css, /\.card-grid\s*\{[^}]*display:\s*grid/)
  assert.match(css, /\.card:hover/)
  assert.match(css, /\.card:focus-within/)
})

test('handbook: five anchors, code sample, lists, back to top', () => {
  const html = htmlBySlug.handbook
  for (const id of ['bench_setup', 'tool_care', 'materials', 'job_notes', 'close_down']) {
    assert.match(html, new RegExp(`id="${id}"`))
    assert.match(html, new RegExp(`href="#${id}"`))
  }
  assert.match(html, /<pre>\s*<code>[\s\S]*<\/code>\s*<\/pre>/)
  assert.match(html, /<ul\b/)
  assert.match(html, /<ol\b/)
  assert.match(html, /href="#top"[^>]*>\s*Back to top\s*</)
  assert.match(html, /class="side-nav"/)
  assert.ok((html.match(/<p\b/g) || []).length >= 10)
  assert.ok((html.match(/<code\b/g) || []).length >= 5)
  assert.ok((html.match(/<li\b/g) || []).length >= 5)
  const sections = [...html.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)]
  assert.ok(sections.length >= 5)
  const ids = []
  for (const sectionMatch of sections) {
    const id = /id="([^"]+)"/.exec(sectionMatch[1])?.[1]
    ids.push(id)
    assert.match(sectionMatch[2], /^\s*<header>[\s\S]*<\/header>/)
    const header = /<header>([\s\S]*?)<\/header>/.exec(sectionMatch[2])[1]
    const heading = /<h[1-6][^>]*>([^<]+)<\/h[1-6]>/.exec(header)[1].trim()
    assert.equal(id, heading.toLowerCase().replace(/ /g, '_'))
  }
  const nav = /<nav class="side-nav"[\s\S]*?<\/nav>/.exec(html)[0]
  const hrefs = [...nav.matchAll(/href="#([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(hrefs, ids)
  assert.match(css, /@media[^{]*min-width:\s*48rem[\s\S]*\.side-nav\s*\{[^}]*position:\s*(sticky|fixed)/)
})

test('open day: hero, three features, sign-up', () => {
  const html = htmlBySlug['open-day']
  assert.match(html, /<svg\b[\s\S]*?<title>[\s\S]*?<\/title>[\s\S]*?<\/svg>/)
  assert.match(html, /href="#reserve"/)
  assert.equal((html.match(/class="feature"/g) || []).length, 3)
  assert.match(html, /id="reserve"/)
  assert.match(html, /id="visit"/)
  assert.match(html, /id="features"/)
  assert.match(html, /<header\b[\s\S]*?<svg\b[\s\S]*?<title>[\s\S]*?<\/title>/)
  const pageNav = /<nav\b[^>]*aria-label="On this page"[^>]*>[\s\S]*?<\/nav>/.exec(html)[0]
  for (const id of ['visit', 'features', 'reserve']) {
    assert.match(pageNav, new RegExp(`href="#${id}"`))
  }
  assert.match(html, /<nav\b[^>]*aria-label="Section pages"/)
  assert.ok((html.match(/<nav\b/g) || []).length >= 2)
  assert.match(html, /<figure\b[\s\S]*<svg\b[\s\S]*<\/svg>\s*<figcaption>[^<]*no video file is shipped[^<]*<\/figcaption>/i)
  const email = /<input\b[^>]*type="email"[^>]*>/.exec(html)[0]
  assert.match(email, /placeholder="[^"]+"/)
  assert.match(email, /required/)
  assert.match(css, /\.site-header\s*\{[^}]*position:\s*sticky/)
})

test('inline SVG is hidden or titled', () => {
  for (const slug of pages) {
    const svgs = htmlBySlug[slug].match(/<svg\b[\s\S]*?<\/svg>/gi) || []
    for (const svg of svgs) {
      const ok = /aria-hidden="true"/.test(svg) || /<title>/.test(svg)
      assert.ok(ok, slug)
    }
  }
})

test('no scripts or external URLs', () => {
  for (const slug of pages) {
    const html = htmlBySlug[slug]
    assert.doesNotMatch(html, /<script\b/i, slug)
    assert.doesNotMatch(html, /https?:/i, slug)
  }
  assert.doesNotMatch(css, /https?:/i)
})

test('nav links to the overview and the other four pages', () => {
  for (const slug of pages) {
    const html = htmlBySlug[slug]
    const hrefs = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1])
    assert.ok(hrefs.includes('../'), slug)
    assert.match(html, />\s*Section 1 overview\s*</)
    for (const other of pages) {
      if (other === slug) {
        assert.ok(!hrefs.includes(`../${other}/`), slug)
      } else {
        assert.ok(hrefs.includes(`../${other}/`), `${slug} -> ${other}`)
      }
    }
    for (const href of hrefs) {
      const allowed = href.startsWith('#') || href === '../' || pages.some((page) => href === `../${page}/`)
      assert.ok(allowed, `${slug} ${href}`)
      if (href.startsWith('#')) continue
      const abs = path.normalize(path.join(path.dirname(pagePath(slug)), href))
      assert.ok(abs.startsWith(section), href)
      if (href === '../') {
        assert.ok(fs.existsSync(abs))
      } else {
        assert.ok(fs.existsSync(path.join(abs, 'index.html')), href)
      }
    }
  }
})

test('footer text and demonstration sentences', () => {
  for (const slug of pages) {
    assert.match(htmlBySlug[slug], /Synthetic workshop example\./, slug)
  }
  for (const slug of ['job-request-form', 'stock-list', 'open-day']) {
    assert.match(htmlBySlug[slug], /Demonstrates [^<]+\./, slug)
  }
})

test('length limits', () => {
  assert.ok(lineCount(css) < 330, `css ${lineCount(css)}`)
  for (const slug of pages) {
    const count = lineCount(htmlBySlug[slug])
    assert.ok(count < 160, `${slug} ${count}`)
  }
})
