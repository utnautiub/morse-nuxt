/** Minimal, safe Markdown formatter for streamed assistant responses. Raw HTML is always escaped. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function inlineMarkdown(value: string): string {
  let html = escapeHtml(value)
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>')
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  return html
}

export function formatChatMarkdown(source: string): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: string[] = []
  let paragraph: string[] = []
  let list: string[] = []
  let listKind: 'ul' | 'ol' | '' = ''
  let codeLines: string[] = []
  let inCode = false

  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push(`<p>${paragraph.map(inlineMarkdown).join('<br>')}</p>`)
    paragraph = []
  }
  const flushList = () => {
    if (!list.length || !listKind) { list = []; listKind = ''; return }
    blocks.push(`<${listKind}>${list.map(item => `<li>${inlineMarkdown(item)}</li>`).join('')}</${listKind}>`)
    list = []
    listKind = ''
  }
  const flushText = () => { flushParagraph(); flushList() }

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      flushText()
      if (inCode) {
        blocks.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
        codeLines = []
        inCode = false
      } else inCode = true
      continue
    }
    if (inCode) { codeLines.push(line); continue }

    if (!line.trim()) { flushText(); continue }
    const heading = line.match(/^\s{0,3}(#{1,3})\s+(.+)$/)
    if (heading) {
      flushText()
      const level = Math.min(4, heading[1]!.length + 1)
      blocks.push(`<h${level}>${inlineMarkdown(heading[2]!)}</h${level}>`)
      continue
    }
    const bullet = line.match(/^\s*[-*•]\s+(.+)$/)
    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/)
    if (bullet || numbered) {
      flushParagraph()
      const nextKind = bullet ? 'ul' : 'ol'
      if (listKind && listKind !== nextKind) flushList()
      listKind = nextKind
      list.push((bullet ?? numbered)![1]!)
      continue
    }
    const quote = line.match(/^\s*>\s?(.*)$/)
    if (quote) {
      flushText()
      blocks.push(`<blockquote>${inlineMarkdown(quote[1]!)}</blockquote>`)
      continue
    }
    flushList()
    paragraph.push(line)
  }

  if (inCode) blocks.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
  flushText()
  return blocks.join('')
}
