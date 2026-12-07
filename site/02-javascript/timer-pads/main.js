import { PadTimer } from './timer.js'
import { loadJson } from '../load-json.js'
const timer = new PadTimer(), steps = ['Cut', 'Sand', 'Glue', 'Finish'], pad = document.querySelector('#pads'), log = document.querySelector('#log')
const data = await loadJson((url) => fetch(url), '../../data/workshop.json').catch((problem) => { document.querySelector('#load-error').textContent = problem.message; return null })
if (data) {
for (const [index, step] of steps.entries()) { const button = document.createElement('button'); button.type = 'button'; button.textContent = `${index + 1}: ${step}`; button.dataset.step = step; pad.append(button) }
function draw() { log.replaceChildren(...timer.log().map((entry) => { const li = document.createElement('li'); li.textContent = `${entry.job}: ${entry.step} — ${entry.elapsedMs} ms (job total ${timer.total(entry.job)} ms)`; return li })) }
pad.addEventListener('click', (event) => { const step = event.target.dataset.step; if (step) { timer.start(document.querySelector('#job').value, step); draw() } })
document.addEventListener('keydown', (event) => { if (/^[1-4]$/.test(event.key) && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) pad.children[Number(event.key) - 1].click() })
document.querySelector('#stop').addEventListener('click', () => { timer.stop(); draw() })
for (const job of data.jobs) { const row = document.createElement('tr'); for (const value of [job.name, job.start, job.minutes, job.end]) { const cell = document.createElement('td'); cell.textContent = value; row.append(cell) } document.querySelector('#jobs').append(row) }
}
