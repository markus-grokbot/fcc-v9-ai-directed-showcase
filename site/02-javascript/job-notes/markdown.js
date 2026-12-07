/** Convert a small, safe Markdown subset to HTML. */
export function toHtml(text) {
  const escaped = String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
  const inline = (line) => line.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*(.+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
  const blocks = escaped.split(/```/)
  return blocks.map((block, index) => {
    if (index % 2) return `<pre><code>${block.trim()}</code></pre>`
    const lines = block.split('\n'), out = []; let list = false
    for (const line of lines) {
      const heading = /^(#{1,6})\s+(.+)$/.exec(line)
      const item = /^\s*[-*+]\s+(.+)$/.exec(line)
      if (item) { if (!list) { out.push('<ul>'); list = true } out.push(`<li>${inline(item[1])}</li>`); continue }
      if (list) { out.push('</ul>'); list = false }
      if (!line.trim()) continue
      if (heading) out.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`)
      else out.push(`<p>${inline(line)}</p>`)
    }
    if (list) out.push('</ul>')
    return out.join('\n')
  }).join('\n').trim()
}
