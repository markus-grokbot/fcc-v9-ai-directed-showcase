import { toHtml } from './markdown.js'
const source = document.querySelector('#source'), preview = document.querySelector('#preview')
function render() { preview.innerHTML = toHtml(source.value) }
source.addEventListener('input', render)
render()
