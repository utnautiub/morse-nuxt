/** Safe, dependency-free Markdown formatter for streamed assistant responses.
 * Raw HTML is always escaped. Morse-oriented inline LaTeX is converted to readable Unicode
 * because the chat UI intentionally does not load a full TeX renderer.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function translateMathExpression(expression: string): string {
  let value = expression
    // Some model responses double-escape TeX commands.
    .replace(/\\\\(?=[A-Za-z])/g, '\\')
    .replace(/\\(?:left|right)\b/g, '')
    .replace(/\\(?:text|mathrm|operatorname|mathit|mathbf)\{([^{}]*)\}/g, '$1')
    .replace(/\\(?:cdot|bullet|centerdot|cdotp)\b/g, '·')
    .replace(/\\(?:dash|textendash|textemdash)\b/g, '—')
    .replace(/\\(?:ldots|cdots|dots)\b/g, '…')
    .replace(/\\times\b/g, '×')
    .replace(/\\(?:leq|le)\b/g, '≤')
    .replace(/\\(?:geq|ge)\b/g, '≥')
    .replace(/\\(?:neq|ne)\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\(?:quad|qquad|enspace|thinspace)\b/g, ' ')
    .replace(/\\[,;!]/g, ' ')
    .replace(/\\-/g, '—')
    .replace(/\\([{}])/g, '$1')
    .replace(/\\([A-Za-z]+)/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  // Recover common malformed tokens found in generated Morse explanations.
  const plainToken = value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  if (/^(?:cdot|bullet|centerdot)$/.test(plainToken)) return '·'
  if (/^(?:dash|dah|dahs|gach)$/.test(plainToken)) return 'gạch'
  if (/^(?:tap|taps|dit|dits|dot|dots)$/.test(plainToken)) return 'chấm'

  // In a math span consisting only of Morse-like punctuation, present the symbols as Morse,
  // not as programming/TeX syntax. A single minus is the Morse dash, not arithmetic subtraction.
  if (/^[\s.·•−—-]+$/.test(value)) {
    value = value
      .replace(/[.•]/g, '·')
      .replace(/[−-]/g, '—')
      .replace(/\s+/g, ' ')
      .trim()
  }
  return value
}

function normalizeInlineMath(html: string): string {
  // Escaped delimiters sometimes leak out of model-generated Markdown: \$\\cdot\$.
  html = html.replace(/\\\$([^\n]*?)\\\$/g, (_match, expression: string) => translateMathExpression(expression))
  // Standard inline TeX: $\\cdot$, $-$, or even a plain word accidentally wrapped in dollars.
  html = html.replace(/(^|[^\\])\$([^$\n]+)\$/g, (_match, prefix: string, expression: string) => `${prefix}${translateMathExpression(expression)}`)
  // Common alternate Markdown math delimiters.
  html = html.replace(/\\\((.*?)\\\)/g, (_match, expression: string) => translateMathExpression(expression))
  html = html.replace(/\\\[([\s\S]*?)\\\]/g, (_match, expression: string) => translateMathExpression(expression))

  // Also normalize bare TeX commands that are not surrounded by delimiters.
  html = html
    .replace(/\\\\(?=(?:cdot|bullet|centerdot|dash|ldots|cdots|dots|times)\b)/g, '\\')
    .replace(/\\(?:cdot|bullet|centerdot|cdotp)\b/g, '·')
    .replace(/\\(?:dash|textendash|textemdash)\b/g, '—')
    .replace(/\\(?:ldots|cdots|dots)\b/g, '…')
    .replace(/\\times\b/g, '×')
    .replace(/\\(?:text|mathrm|operatorname|mathit|mathbf)\{([^{}]*)\}/g, '$1')
    .replace(/\\(?:left|right)\b/g, '')
    // If a model writes a Morse sequence outside delimiters, normalize dashes adjacent to dots
    // without mistaking sentence-ending periods for Morse dots.
    .replace(/(·(?:\s*·)*)\s*-(?=\s|[.,;!?]|$)/g, '$1 —')
    .replace(/(^|[\s(])-(?=\s*·)/g, '$1—')
  return html
}

function inlineMarkdown(value: string): string {
  let html = escapeHtml(value)
  const codeFragments: string[] = []
  // Protect inline code from math/Markdown normalization, then restore it after formatting.
  html = html.replace(/`([^`\n]+)`/g, (_match, code: string) => {
    const index = codeFragments.push(code) - 1
    return `\uE000CHATCODE${index}\uE001`
  })
  html = normalizeInlineMath(html)
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  html = html.replace(/\uE000CHATCODE(\d+)\uE001/g, (_match, index: string) => `<code>${codeFragments[Number(index)] ?? ''}</code>`)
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
