import { toHtml } from './markdown.js'
const source = document.querySelector('#source'), preview = document.querySelector('#preview')
function render() { preview.innerHTML = toHtml(source.value) }
let pending
source.addEventListener('input', () => { clearTimeout(pending); pending = setTimeout(render, 400) })
render()
