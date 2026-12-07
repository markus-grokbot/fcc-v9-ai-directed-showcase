import { Poll } from './vote.js'
import { loadJson } from '../load-json.js'
const data = await loadJson((url) => fetch(url), '../../data/workshop.json').catch((problem) => { document.querySelector('#load-error').textContent = problem.message; return null })
if (data) {
const poll = new Poll(data.tools.map((tool) => tool.name)), options = document.querySelector('#options')
for (const [index, tool] of data.tools.entries()) { const label = document.createElement('label'), radio = document.createElement('input'); radio.type = 'radio'; radio.name = 'tool'; radio.value = tool.name; radio.id = `tool-${index}`; label.htmlFor = radio.id; label.append(radio, document.createTextNode(` ${tool.name}`)); options.append(label) }
document.querySelector('#vote').addEventListener('submit', (event) => { event.preventDefault(); const selected = new FormData(event.currentTarget).get('tool'), message = document.querySelector('#message'); try { if (!selected) throw new Error('Choose a tool first'); poll.cast('bench-voter', selected); message.textContent = 'Vote recorded.' } catch (error) { message.textContent = error.message } const tally = poll.tally(), max = Math.max(1, ...Object.values(tally)), results = document.querySelector('#results'); results.replaceChildren(...Object.entries(tally).map(([name, count]) => { const li = document.createElement('li'), bar = document.createElement('progress'); bar.max = max; bar.value = count; bar.setAttribute('aria-label', `${name}: ${count} votes`); li.append(document.createTextNode(`${name}: ${count} `), bar); return li })) })
}
