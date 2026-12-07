import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { toHtml } from '../site/02-javascript/job-notes/markdown.js'
import { PadTimer } from '../site/02-javascript/timer-pads/timer.js'
import { Poll } from '../site/02-javascript/tool-vote/vote.js'
import { StockLedger } from '../site/02-javascript/ledger/ledger.js'
import { loadForecast, outdoorDay, MAX_WIND_KPH, MAX_RAIN_MM } from '../site/02-javascript/forecast/forecast.js'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), section = path.join(root, 'site/02-javascript')
const read = (file) => fs.readFileSync(file, 'utf8')
const data = JSON.parse(read(path.join(root, 'site/data/workshop.json')))
const pages = ['job-notes', 'timer-pads', 'tool-vote', 'ledger', 'forecast']
const timerWith = (times) => { let index = 0; return new PadTimer(() => times[index++]) }

test('markdown: empty input', () => assert.equal(toHtml(''), ''))
test('markdown: heading levels', () => assert.equal(toHtml('# Bench\n## Work'), '<h1>Bench</h1>\n<h2>Work</h2>'))
test('markdown: bold', () => assert.equal(toHtml('**safe**'), '<p><strong>safe</strong></p>'))
test('markdown: italic', () => assert.equal(toHtml('*soft*'), '<p><em>soft</em></p>'))
test('markdown: inline code', () => assert.equal(toHtml('`slot`'), '<p><code>slot</code></p>'))
test('markdown: list grouping', () => assert.equal(toHtml('- cut\n- sand'), '<ul>\n<li>cut</li>\n<li>sand</li>\n</ul>'))
test('markdown: paragraph conversion', () => assert.equal(toHtml('one\ntwo'), '<p>one</p>\n<p>two</p>'))
test('markdown: fenced code block', () => assert.equal(toHtml('```\na < b\n```'), '<pre><code>a &lt; b</code></pre>'))
test('markdown: script input stays inert', () => assert.equal(toHtml('<script>alert(1)</script>'), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>'))
test('markdown: javascript text stays inert', () => assert.equal(toHtml('[go](javascript:alert(1))'), '<p>[go](javascript:alert(1))</p>'))
test('markdown: nested bold and italic', () => assert.equal(toHtml('**bold *inside***'), '<p><strong>bold <em>inside</em></strong></p>'))
test('markdown: escaped ampersand', () => assert.equal(toHtml('A & B'), '<p>A &amp; B</p>'))
test('markdown: quote characters escaped', () => assert.equal(toHtml('"x" \'y\''), '<p>&quot;x&quot; &#39;y&#39;</p>'))
test('markdown: heading with inline markup', () => assert.equal(toHtml('### **Task**'), '<h3><strong>Task</strong></h3>'))
test('markdown: adjacent lists separated by paragraph', () => assert.match(toHtml('- a\ntext\n- b'), /<\/ul>\n<p>text<\/p>\n<ul>/))

test('timer: starts and stops a step', () => { const timer = timerWith([10, 25]); timer.start('shelf', 'cut'); assert.equal(timer.stop().elapsedMs, 15) })
test('timer: logs job and step', () => { const timer = timerWith([1, 4]); timer.start('shelf', 'sand'); timer.stop(); assert.deepEqual(timer.log()[0], { job: 'shelf', step: 'sand', elapsedMs: 3 }) })
test('timer: accumulates job total', () => { const timer = timerWith([0, 5, 8, 20]); timer.start('shelf', 'cut'); timer.stop(); timer.start('shelf', 'glue'); timer.stop(); assert.equal(timer.total('shelf'), 17) })
test('timer: totals stay separate by job', () => { const timer = timerWith([0, 6]); timer.start('shelf', 'cut'); timer.stop(); assert.equal(timer.total('stool'), 0) })
test('timer: starting a step stops prior step', () => { const timer = timerWith([0, 5, 7]); timer.start('shelf', 'cut'); timer.start('shelf', 'sand'); assert.equal(timer.log()[0].elapsedMs, 5) })
test('timer: stop without active step returns null', () => assert.equal(new PadTimer(() => 0).stop(), null))
test('timer: reset clears log and running state', () => { const timer = timerWith([0]); timer.start('shelf', 'cut'); timer.reset(); assert.deepEqual(timer.log(), []); assert.equal(timer.stop(), null) })
test('timer: log is a defensive copy', () => { const timer = timerWith([0, 2]); timer.start('shelf', 'cut'); timer.stop(); timer.log().pop(); assert.equal(timer.log().length, 1) })
test('timer: elapsed time cannot be negative', () => { const timer = timerWith([8, 3]); timer.start('shelf', 'cut'); assert.equal(timer.stop().elapsedMs, 0) })
test('timer: zero duration is logged', () => { const timer = timerWith([4, 4]); timer.start('shelf', 'cut'); assert.equal(timer.stop().elapsedMs, 0) })

test('poll: initial tally has zero options', () => assert.deepEqual(new Poll(['Saw']).tally(), { Saw: 0 }))
test('poll: casts a valid vote', () => { const poll = new Poll(['Saw']); poll.cast('v1', 'Saw'); assert.equal(poll.tally().Saw, 1) })
test('poll: rejects unknown option', () => assert.throws(() => new Poll(['Saw']).cast('v1', 'Plane'), RangeError))
test('poll: rejects repeat voter', () => { const poll = new Poll(['Saw']); poll.cast('v1', 'Saw'); assert.throws(() => poll.cast('v1', 'Saw'), /already voted/) })
test('poll: returns unique winner', () => { const poll = new Poll(['Saw', 'Plane']); poll.cast('v1', 'Saw'); assert.deepEqual(poll.winners(), ['Saw']) })
test('poll: returns tied leaders', () => { const poll = new Poll(['Saw', 'Plane']); poll.cast('v1', 'Saw'); poll.cast('v2', 'Plane'); assert.deepEqual(poll.winners(), ['Saw', 'Plane']) })
test('poll: empty options tally empty', () => assert.deepEqual(new Poll([]).tally(), {}))
test('poll: empty poll has no winner', () => assert.deepEqual(new Poll([]).winners(), []))
test('poll: unvoted options retained in tally', () => assert.deepEqual(new Poll(['Saw', 'Plane']).tally(), { Saw: 0, Plane: 0 }))
test('poll: voter can select any one option', () => { const poll = new Poll(['Saw', 'Plane']); poll.cast('v1', 'Plane'); assert.equal(poll.tally().Plane, 1) })

test('ledger: status at zero is out', () => assert.equal(new StockLedger().status('x'), 'out'))
test('ledger: status at one is low', () => { const l = new StockLedger(); l.receive('x', 1); assert.equal(l.status('x'), 'low') })
test('ledger: status at three is low', () => { const l = new StockLedger(); l.receive('x', 3); assert.equal(l.status('x'), 'low') })
test('ledger: status at four is in stock', () => { const l = new StockLedger(); l.receive('x', 4); assert.equal(l.status('x'), 'in stock') })
test('ledger: receive increases quantity', () => { const l = new StockLedger(); l.receive('x', 2); assert.equal(l.quantity('x'), 2) })
test('ledger: issue decreases quantity', () => { const l = new StockLedger([{ name: 'x', quantity: 3 }]); l.issue('x', 2); assert.equal(l.quantity('x'), 1) })
test('ledger: rejects fractional quantities', () => { const l = new StockLedger(); assert.throws(() => l.receive('x', 1.5), RangeError); assert.equal(l.quantity('x'), 0) })
test('ledger: rejects overdraw', () => assert.throws(() => new StockLedger().issue('x', 1), RangeError))
test('ledger: rejects negative issue quantity', () => assert.throws(() => new StockLedger().issue('x', -1), RangeError))
test('ledger: rejects zero issue quantity', () => assert.throws(() => new StockLedger().issue('x', 0), RangeError))
test('ledger: rejects negative receive quantity', () => assert.throws(() => new StockLedger().receive('x', -1), RangeError))
test('ledger: rejects zero receive quantity', () => assert.throws(() => new StockLedger().receive('x', 0), RangeError))
test('ledger: history records transactions', () => { const l = new StockLedger(); l.receive('x', 2); assert.deepEqual(l.history[0], { item: 'x', qty: 2, action: 'receive' }) })
test('ledger: history is a defensive copy', () => { const l = new StockLedger(); l.receive('x', 2); const history = l.history; history.pop(); assert.equal(l.history.length, 1) })
test('ledger: unknown quantity is zero', () => assert.equal(new StockLedger().quantity('unknown'), 0))

test('forecast: loads an ok response', async () => assert.deepEqual(await loadForecast(async () => ({ ok: true, json: async () => ({ days: [] }) }), 'fixture'), { days: [] }))
test('forecast: rejects non-ok response', async () => await assert.rejects(loadForecast(async () => ({ ok: false, status: 503 }), 'fixture'), /503/))
test('forecast: rejects invalid JSON', async () => await assert.rejects(loadForecast(async () => ({ ok: true, json: async () => { throw new SyntaxError() } }), 'fixture'), /invalid JSON/))
test('forecast: rejects invalid data shape', async () => await assert.rejects(loadForecast(async () => ({ ok: true, json: async () => ({ days: 'no' }) }), 'fixture'), /invalid JSON/))
test('forecast: reports fetch errors clearly', async () => await assert.rejects(loadForecast(async () => { throw new Error('offline') }, 'fixture'), /Could not load forecast/))
test('forecast: accepts threshold edges', () => assert.equal(outdoorDay({ windKph: MAX_WIND_KPH, rainMm: MAX_RAIN_MM }), true))
test('forecast: rejects wind above threshold', () => assert.equal(outdoorDay({ windKph: MAX_WIND_KPH + 1, rainMm: 0 }), false))
test('forecast: rejects any rain above threshold', () => assert.equal(outdoorDay({ windKph: 0, rainMm: MAX_RAIN_MM + 0.1 }), false))
test('forecast: rejects missing measurements', () => assert.equal(outdoorDay({}), false))
test('forecast: rejects negative wind', () => assert.equal(outdoorDay({ windKph: -1, rainMm: 0 }), false))

test('structure: all pages have required landmarks and stylesheet order', () => { for (const slug of pages) { const html = read(path.join(section, slug, 'index.html')); assert.match(html, /<html lang="en">/); assert.match(html, /href="\.\.\/\.\.\/styles\/tokens\.css"[\s\S]*href="\.\.\/\.\.\/01-responsive-web-design\/workshop\.css"/); assert.match(html, /<main id="main" class="wrap" tabindex="-1">/); assert.equal((html.match(/<h1\b/g) || []).length, 1) } })
test('structure: nav destinations and scripts resolve', () => { for (const slug of pages) { const file = path.join(section, slug, 'index.html'), html = read(file); assert.match(html, /<script type="module" src="main.js"><\/script>/); assert.ok(fs.existsSync(path.join(section, slug, 'main.js'))); for (const href of [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1])) if (href.startsWith('../')) assert.ok(fs.existsSync(path.resolve(path.dirname(file), href, 'index.html')) || fs.existsSync(path.resolve(path.dirname(file), href))) } })
test('structure: pages avoid inline handlers and external URLs', () => { for (const slug of pages) { const html = read(path.join(section, slug, 'index.html')); assert.doesNotMatch(html, /\son[a-z]+=/i); assert.doesNotMatch(html, /https?:/i) } })
test('structure: pages stay under 90 lines', () => { for (const slug of pages) assert.ok(read(path.join(section, slug, 'index.html')).split('\n').length < 90) })
test('cross-section: converter sample matches handbook job note', () => { const handbook = read(path.join(root, 'site/01-responsive-web-design/handbook/index.html')); const sample = /<section id="job_notes">[\s\S]*?<pre><code>([\s\S]*?)<\/code><\/pre>/.exec(handbook)[1]; const page = read(path.join(section, 'job-notes/index.html')); assert.equal(/<textarea[^>]*>([\s\S]*?)<\/textarea>/.exec(page)[1], sample) })
test('cross-section: ledger seed matches workshop data and statuses', () => { const ledger = new StockLedger(data.materials); for (const material of data.materials) { assert.equal(ledger.quantity(material.name), material.quantity); assert.equal(ledger.status(material.name), material.status) } })
test('cross-section: poll options match shared tools and tool cards', () => { const cards = read(path.join(root, 'site/01-responsive-web-design/tool-cards/index.html')); assert.deepEqual(data.tools.map((tool) => tool.name), [...cards.matchAll(/<h2>([^<]+)<\/h2>/g)].map((match) => match[1])); assert.deepEqual(Object.keys(new Poll(data.tools.map((tool) => tool.name)).tally()), data.tools.map((tool) => tool.name)) })
test('cross-section: timer durations show shared job values', () => { const page = read(path.join(section, 'timer-pads/index.html')); assert.match(page, /Job durations/); assert.match(read(path.join(section, 'timer-pads/main.js')), /workshop\.json/) })
test('cross-section: forecast fixture has five synthetic days', () => assert.equal(JSON.parse(read(path.join(section, 'forecast/forecast.json'))).days.length, 5))
