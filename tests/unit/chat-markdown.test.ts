import test from 'node:test'
import assert from 'node:assert/strict'
import { formatChatMarkdown } from '../../app/utils/chat-markdown'

test('renders inline Morse LaTeX as readable Unicode symbols', () => {
  const html = formatChatMarkdown(String.raw`E ($\cdot$) đối với T ($-$); A ($\cdot -$).`)
  assert.match(html, /E \(·\)/)
  assert.match(html, /T \(—\)/)
  assert.match(html, /A \(· —\)/)
  assert.doesNotMatch(html, /\$|\\cdot|\\dash/)
})

test('handles double-escaped LaTeX returned by a model', () => {
  const html = formatChatMarkdown(String.raw`E ($\\cdot$), T ($\\dash$).`)
  assert.match(html, /E \(·\), T \(—\)/)
  assert.doesNotMatch(html, /\$|\\cdot|\\dash/)
})

test('removes math delimiters around plain text and repairs common generated tokens', () => {
  const html = formatChatMarkdown(String.raw`Âm tích ($taps$) và te ($gạch$), ký hiệu ($cdot$).`)
  assert.match(html, /Âm tích \(chấm\) và te \(gạch\), ký hiệu \(·\)/)
  assert.doesNotMatch(html, /\$|taps|cdot/)
})

test('supports alternate TeX delimiters and bare TeX symbols', () => {
  const html = formatChatMarkdown(String.raw`E là \(\cdot\), T là \(-\), còn A là \cdot -.`)
  assert.match(html, /E là ·, T là —, còn A là · —\./)
  assert.doesNotMatch(html, /\\cdot|\\\(|\\\)|\$-/)
})

test('keeps inline code literal and continues escaping raw HTML', () => {
  const html = formatChatMarkdown('Gõ `\\cdot` và <script>alert(1)</script>')
  assert.match(html, /<code>\\cdot<\/code>/)
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.doesNotMatch(html, /<script>/)
})


test('keeps Markdown formatting when the assistant uses Unicode Morse symbols', () => {
  const html = formatChatMarkdown('**Mã Morse** gồm E (·), T (—), A (· —).\n\n- **E:** một chấm.\n- **T:** một gạch.')
  assert.match(html, /<strong>Mã Morse<\/strong>/)
  assert.match(html, /E \(·\), T \(—\), A \(· —\)/)
  assert.match(html, /<strong>E:<\/strong> một chấm\./)
  assert.match(html, /<strong>T:<\/strong> một gạch\./)
})

test('keeps Markdown formatting while normalizing legacy inline Morse LaTeX', () => {
  const html = formatChatMarkdown(String.raw`**Mã Morse** gồm E ($\cdot$) và T ($-$).`)
  assert.match(html, /<strong>Mã Morse<\/strong>/)
  assert.match(html, /E \(·\) và T \(—\)/)
  assert.doesNotMatch(html, /\$|\\cdot/)
})
