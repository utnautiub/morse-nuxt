// Kiểm tra tĩnh các tệp .vue (không cần Nuxt/Vue): cú pháp script, thẻ template đóng/mở, biến dùng trong template
// có tồn tại không, component có tồn tại không, import nội bộ có trỏ đúng tệp không.
//   node scripts/check-sfc.mjs            — kiểm tra toàn bộ app/
// Đây là lưới an toàn bổ sung, KHÔNG thay thế `nuxi typecheck` (vue-tsc) và việc chạy thử ứng dụng.
import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const APP = path.join(ROOT, 'app')
const walk = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, out) : out.push(p) } return out }
const rel = (p) => path.relative(ROOT, p)

// ---------- tên tự động import (composables, utils, stores) và component ----------
const AUTO = new Set(`ref computed reactive readonly shallowRef shallowReactive toRef toRefs toRaw unref isRef watch watchEffect watchPostEffect nextTick onMounted onBeforeMount onUnmounted onBeforeUnmount onUpdated onScopeDispose onActivated onDeactivated provide inject useSlots useAttrs useTemplateRef getCurrentInstance defineComponent h resolveComponent triggerRef customRef effectScope markRaw defineAsyncComponent useId
defineProps defineEmits defineModel defineExpose withDefaults defineOptions defineSlots
useRoute useRouter navigateTo definePageMeta useHead useSeoMeta useRuntimeConfig useNuxtApp $fetch useState useAsyncData useFetch defineNuxtPlugin defineNuxtRouteMiddleware useCookie createError showError clearError useError useAppConfig onBeforeRouteLeave onBeforeRouteUpdate
defineStore storeToRefs acceptHMRUpdate`.split(/\s+/))
for (const dir of ['composables', 'utils', 'stores']) {
  const d = path.join(APP, dir); if (!fs.existsSync(d)) continue
  for (const f of walk(d).filter(f => /\.(ts|js)$/.test(f))) {
    const src = fs.readFileSync(f, 'utf8')
    for (const m of src.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) AUTO.add(m[1])
    for (const m of src.matchAll(/^export\s*\{([^}]+)\}/gm)) m[1].split(',').forEach(x => { const n = x.trim().split(/\s+as\s+/).pop(); if (n) AUTO.add(n) })
    for (const m of src.matchAll(/^export\s+\*\s+from\s+['"]([^'"]+)['"]/gm)) {          // barrel: export * from './x'
      const t = path.resolve(path.dirname(f), m[1]); const c = [t + '.ts', path.join(t, 'index.ts')].find(fs.existsSync)
      if (c) for (const mm of fs.readFileSync(c, 'utf8').matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) AUTO.add(mm[1])
    }
  }
}
const pascal = (s) => s.split(/[-_]+/).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join('')
const COMPONENTS = new Set(['NuxtPage', 'NuxtLayout', 'NuxtLink', 'ClientOnly', 'Teleport', 'Transition', 'TransitionGroup', 'KeepAlive', 'Suspense', 'Component', 'RouterLink', 'NuxtRouteAnnouncer', 'NuxtLoadingIndicator', 'VitePwaManifest', 'NuxtPwaAssets', 'NuxtPwaManifest'])
const cdir = path.join(APP, 'components')
for (const f of walk(cdir).filter(f => f.endsWith('.vue'))) {
  const parts = path.relative(cdir, f).replace(/\.vue$/, '').split(path.sep)
  const base = pascal(parts.pop())
  if (parts[0] === 'ui') COMPONENTS.add(base)                                   // components/ui: không thêm tiền tố (nuxt.config: pathPrefix false)
  else { const prefix = parts.map(pascal).join(''); COMPONENTS.add(base.startsWith(prefix) ? base : prefix + base) }
}
const GLOBALS = new Set('Infinity undefined NaN isFinite isNaN parseFloat parseInt decodeURI decodeURIComponent encodeURI encodeURIComponent Math Number Date Array Object Boolean String RegExp Map Set JSON Intl BigInt console Error Symbol $event $attrs $slots $emit $props $refs $el $route $router true false null'.split(' '))

// ---------- phân tích script ----------
const bindingNames = (name, out) => {
  if (ts.isIdentifier(name)) out.add(name.text)
  else for (const el of name.elements) if (ts.isBindingElement(el)) bindingNames(el.name, out)
}
function scriptInfo(code, file) {
  const errors = [], declared = new Set(), refs = new Set()
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS)
  const tr = ts.transpileModule(code, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } })
  for (const d of tr.diagnostics || []) errors.push(`script: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`)
  const ifaces = new Map()
  sf.forEachChild(n => { if (ts.isInterfaceDeclaration(n)) ifaces.set(n.name.text, n); if (ts.isTypeAliasDeclaration(n)) ifaces.set(n.name.text, n) })
  const memberNames = (t) => {
    const out = []
    const lit = ts.isTypeReferenceNode(t) ? ifaces.get(t.typeName.getText()) : t
    const members = lit && (lit.members || (lit.type && lit.type.members))
    if (members) for (const m of members) if (m.name) out.push(m.name.getText().replace(/['"]/g, ''))
    return out
  }
  const handleCall = (call, varName) => {
    const callee = call.expression.getText()
    const inner = callee === 'withDefaults' ? call.arguments[0] : call
    if (!inner || !ts.isCallExpression(inner)) return
    if (inner.expression.getText() === 'defineProps') {
      if (inner.typeArguments && inner.typeArguments[0]) memberNames(inner.typeArguments[0]).forEach(n => declared.add(n))
      const a = inner.arguments[0]
      if (a && ts.isObjectLiteralExpression(a)) a.properties.forEach(p => p.name && declared.add(p.name.getText().replace(/['"]/g, '')))
      if (a && ts.isArrayLiteralExpression(a)) a.elements.forEach(e => ts.isStringLiteral(e) && declared.add(e.text))
    }
  }
  sf.forEachChild(n => {
    if (ts.isImportDeclaration(n) && n.importClause) {
      const ic = n.importClause
      if (ic.name) declared.add(ic.name.text)
      if (ic.namedBindings) ts.isNamespaceImport(ic.namedBindings) ? declared.add(ic.namedBindings.name.text) : ic.namedBindings.elements.forEach(e => declared.add(e.name.text))
      const spec = n.moduleSpecifier.text
      if (/^(~|@)\//.test(spec)) { const t = path.join(APP, spec.slice(2)); if (![t, t + '.ts', t + '.vue', t + '.js', path.join(t, 'index.ts')].some(c => fs.existsSync(c) && fs.statSync(c).isFile())) errors.push(`import không tìm thấy tệp: ${spec}`) }
      else if (spec.startsWith('.')) { const t = path.resolve(path.dirname(file), spec); if (![t, t + '.ts', t + '.vue', t + '.js', path.join(t, 'index.ts')].some(c => fs.existsSync(c) && fs.statSync(c).isFile())) errors.push(`import không tìm thấy tệp: ${spec}`) }
    }
    if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) {
      bindingNames(d.name, declared)
      if (d.initializer && ts.isCallExpression(d.initializer)) {
        const c = d.initializer.expression.getText()
        if (['ref', 'computed', 'shallowRef', 'toRef', 'useSyncedRecord', 'useTemplateRef'].includes(c) && ts.isIdentifier(d.name)) refs.add(d.name.text)
        handleCall(d.initializer, d.name.getText())
      }
    }
    if (ts.isExpressionStatement(n) && ts.isCallExpression(n.expression)) handleCall(n.expression, null)
    if (ts.isFunctionDeclaration(n) && n.name) declared.add(n.name.text)
    if (ts.isClassDeclaration(n) && n.name) declared.add(n.name.text)
    if (ts.isEnumDeclaration(n)) declared.add(n.name.text)
  })
  // biến dùng trong script nhưng không khai báo / không tự import
  const used = new Set()
  const scopeStack = [new Set()]
  const inScope = (nm) => scopeStack.some(s => s.has(nm))
  const visit = (n) => {
    if (ts.isFunctionLike(n) && n.parameters) { const s = new Set(); n.parameters.forEach(p => bindingNames(p.name, s)); if (n.name && ts.isIdentifier(n.name)) s.add(n.name.text); scopeStack.push(s); ts.forEachChild(n, visit); scopeStack.pop(); return }
    if (ts.isBlock(n) || ts.isCaseBlock(n)) { const s = new Set(); n.forEachChild(c => { if (ts.isVariableStatement(c)) c.declarationList.declarations.forEach(d => bindingNames(d.name, s)); if (ts.isFunctionDeclaration(c) && c.name) s.add(c.name.text) }); scopeStack.push(s); ts.forEachChild(n, visit); scopeStack.pop(); return }
    if (ts.isForStatement(n) || ts.isForOfStatement(n) || ts.isForInStatement(n)) { const s = new Set(); const init = n.initializer; if (init && ts.isVariableDeclarationList(init)) init.declarations.forEach(d => bindingNames(d.name, s)); scopeStack.push(s); ts.forEachChild(n, visit); scopeStack.pop(); return }
    if (ts.isCatchClause(n) && n.variableDeclaration) { const s = new Set(); bindingNames(n.variableDeclaration.name, s); scopeStack.push(s); ts.forEachChild(n, visit); scopeStack.pop(); return }
    if (ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return
    if (ts.isIdentifier(n)) {
      const p = n.parent
      const isRef = !(ts.isPropertyAccessExpression(p) && p.name === n) && !(ts.isPropertyAssignment(p) && p.name === n) && !(ts.isPropertyDeclaration(p) && p.name === n) && !(ts.isBindingElement(p) && p.propertyName === n)
        && !(ts.isVariableDeclaration(p) && p.name === n) && !(ts.isParameter(p) && p.name === n) && !(ts.isBindingElement(p) && p.name === n) && !(ts.isImportSpecifier(p) || ts.isImportClause(p)) && !(ts.isFunctionDeclaration(p) && p.name === n)
        && !(ts.isMethodDeclaration(p) && p.name === n) && !(ts.isShorthandPropertyAssignment(p) && false) && !ts.isLabeledStatement(p) && !(ts.isQualifiedName(p)) && !ts.isMetaProperty(p) && !(ts.isEnumMember(p)) && !(ts.isNamedTupleMember?.(p)) && !(ts.isPropertySignature(p))
      if (isRef) used.add(n.text + '@' + (inScope(n.text) ? 'l' : 'g'))
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  for (const u of used) { const [nm, k] = u.split('@'); if (k === 'g' && !declared.has(nm) && !AUTO.has(nm) && !GLOBALS.has(nm) && !JS_GLOBALS.has(nm)) errors.push(`script: "${nm}" chưa khai báo / chưa import`) }
  return { errors, declared, refs }
}
const SVG_TAGS = new Set('linearGradient radialGradient clipPath foreignObject textPath feGaussianBlur feOffset feBlend feColorMatrix feMerge feMergeNode feFlood feComposite animateTransform'.split(' '))
const JS_GLOBALS = new Set('window document navigator location localStorage sessionStorage setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame fetch URL Blob File FileReader AbortController Event CustomEvent Promise Uint8Array Uint16Array Int16Array Float32Array ArrayBuffer DataView TextEncoder TextDecoder crypto indexedDB matchMedia speechSynthesis SpeechSynthesisUtterance AudioContext OfflineAudioContext AudioBuffer HTMLElement HTMLInputElement HTMLTextAreaElement HTMLSelectElement HTMLDivElement KeyboardEvent ClipboardEvent MouseEvent Node Element confirm alert prompt performance structuredClone queueMicrotask btoa atob escape history process import ResizeObserver IntersectionObserver MutationObserver'.split(' '))

// ---------- phân tích template ----------
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '))
function parseTemplate(src) {
  const root = { tag: '#root', attrs: [], children: [], line: 1 }
  const stack = [root], errors = []
  let i = 0
  const lineAt = (idx) => src.slice(0, idx).split('\n').length
  const top = () => stack[stack.length - 1]
  while (i < src.length) {
    if (src.startsWith('<!--', i)) { const e = src.indexOf('-->', i); if (e < 0) { errors.push('comment không đóng'); break } i = e + 3; continue }
    if (src[i] === '<' && /[A-Za-z]/.test(src[i + 1] || '')) {
      const start = i; i++
      let name = ''; while (i < src.length && /[^\s/>]/.test(src[i])) name += src[i++]
      const attrs = []
      for (;;) {
        while (i < src.length && /\s/.test(src[i])) i++
        if (src[i] === '>' || (src[i] === '/' && src[i + 1] === '>') || i >= src.length) break
        let an = ''; while (i < src.length && /[^\s=/>]/.test(src[i])) an += src[i++]
        let av = null
        while (i < src.length && /\s/.test(src[i])) i++
        if (src[i] === '=') {
          i++; while (i < src.length && /\s/.test(src[i])) i++
          if (src[i] === '"' || src[i] === "'") { const q = src[i++]; const e = src.indexOf(q, i); if (e < 0) { errors.push(`dòng ${lineAt(start)}: thuộc tính ${an} thiếu dấu đóng ${q}`); i = src.length; break } av = src.slice(i, e); i = e + 1 }
          else { let v = ''; while (i < src.length && /[^\s>]/.test(src[i])) v += src[i++]; av = v }
        }
        if (an) attrs.push([an, av])
      }
      const selfClose = src[i] === '/'; if (selfClose) i++
      i++   // '>'
      const el = { tag: name, attrs, children: [], line: lineAt(start) }
      top().children.push(el)
      if (!selfClose && !VOID.has(name.toLowerCase())) stack.push(el)
      continue
    }
    if (src.startsWith('</', i)) {
      const e = src.indexOf('>', i); const name = src.slice(i + 2, e).trim()
      const t = stack.pop()
      if (!t || t.tag === '#root' || t.tag !== name) { errors.push(`dòng ${lineAt(i)}: </${name}> không khớp với <${t ? t.tag : '?'}> (mở ở dòng ${t ? t.line : '?'})`); if (t && t.tag === '#root') stack.push(t) }
      i = e + 1; continue
    }
    let j = src.indexOf('<', i + 1); if (j < 0) j = src.length
    const text = src.slice(i, j)
    for (const m of text.matchAll(/\{\{([\s\S]*?)\}\}/g)) top().children.push({ tag: '#expr', expr: m[1], line: lineAt(i + (m.index || 0)) })
    i = j
  }
  for (const t of stack.slice(1)) errors.push(`<${t.tag}> (dòng ${t.line}) không được đóng`)
  return { root, errors }
}
const parseExpr = (code) => {
  const wrapped = `(${code}\n)`
  const sf = ts.createSourceFile('x.ts', wrapped, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS)
  if (!sf.parseDiagnostics.length) return sf
  return ts.createSourceFile('x.ts', code, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS)
}
function freeIds(code) {
  const sf = parseExpr(code); const out = new Set(); const stack = [new Set()]
  const loc = (n) => stack.some(s => s.has(n))
  const visit = (n) => {
    if (ts.isFunctionLike(n) && n.parameters) { const s = new Set(); n.parameters.forEach(p => bindingNames(p.name, s)); stack.push(s); ts.forEachChild(n, visit); stack.pop(); return }
    if (ts.isBlock(n)) { const s = new Set(); n.forEachChild(c => { if (ts.isVariableStatement(c)) c.declarationList.declarations.forEach(d => bindingNames(d.name, s)) }); stack.push(s); ts.forEachChild(n, visit); stack.pop(); return }
    if (ts.isTypeNode(n)) return
    if (ts.isIdentifier(n)) {
      const p = n.parent
      const skip = (ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n) || (ts.isBindingElement(p) && p.propertyName === n) || (ts.isVariableDeclaration(p) && p.name === n) || (ts.isParameter(p) && p.name === n) || (ts.isBindingElement(p) && p.name === n) || ts.isQualifiedName(p) || ts.isMetaProperty(p)
      if (!skip && !loc(n.text)) out.add(n.text)
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return { ids: out, syntaxError: sf.parseDiagnostics.length ? ts.flattenDiagnosticMessageText(sf.parseDiagnostics[0].messageText, '\n') : null }
}
const patternNames = (pat) => {
  if (!pat || !pat.trim()) return []
  const sf = ts.createSourceFile('x.ts', `(${pat}) => 0`, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS)
  const out = new Set(); const f = sf.statements[0]?.expression?.expression ?? sf.statements[0]?.expression
  const fn = f && (ts.isArrowFunction(f) ? f : null)
  if (fn) fn.parameters.forEach(p => bindingNames(p.name, out))
  return [...out]
}
function checkTemplate(root, declared, refs, file, errors) {
  const known = (n, scope) => scope.has(n) || declared.has(n) || AUTO.has(n) || GLOBALS.has(n)
  const checkExpr = (code, scope, line, what) => {
    const { ids, syntaxError } = freeIds(code)
    if (syntaxError) { errors.push(`template dòng ${line}: lỗi cú pháp trong ${what}: ${syntaxError}  →  ${code.trim().slice(0, 80)}`); return }
    for (const id of ids) if (!known(id, scope)) errors.push(`template dòng ${line}: "${id}" chưa khai báo (${what})`)
    for (const r of refs) if (new RegExp(`(^|[^\\w$.])${r.replace('$', '\\$')}\\.value\\b`).test(code)) errors.push(`template dòng ${line}: dùng "${r}.value" trong template (ref tự giải nén, bỏ ".value")`)
  }
  const walkEl = (el, scope) => {
    if (el.tag === '#expr') { checkExpr(el.expr, scope, el.line, '{{ }}'); return }
    let inner = scope
    const names = []
    for (const [an, av] of el.attrs) {
      if (an === 'v-for' && av) { const m = av.match(/^([\s\S]*?)\s+(?:in|of)\s+([\s\S]*)$/); if (m) { let left = m[1].trim(); if (left.startsWith('(') && left.endsWith(')')) left = left.slice(1, -1); names.push(...patternNames(left)); checkExpr(m[2], scope, el.line, 'v-for'); } else errors.push(`template dòng ${el.line}: v-for sai cú pháp: ${av}`) }
      if (an.startsWith('#') || an.startsWith('v-slot')) names.push(...patternNames(av || ''))
      if (an === 'slot-scope') names.push(...patternNames(av || ''))
    }
    if (names.length) { inner = new Set(scope); names.forEach(n => inner.add(n)) }
    for (const [an, av] of el.attrs) {
      if (av == null) continue
      if (an === 'v-for' || an.startsWith('#') || an.startsWith('v-slot') || an === 'slot-scope') continue
      if (an.startsWith(':') || an.startsWith('v-bind:') || an.startsWith('@') || an.startsWith('v-on:') || an.startsWith('v-model') || /^v-(if|else-if|show|html|text)$/.test(an) || an === 'v-bind') checkExpr(av, inner, el.line, an)
    }
    // thẻ component có tồn tại không? (bỏ qua thẻ SVG viết hoa giữa chữ như linearGradient, clipPath)
    if (!/^[a-z][a-z0-9]*$/.test(el.tag) && !SVG_TAGS.has(el.tag) && el.tag !== 'template' && el.tag !== 'slot' && el.tag !== 'component' && !el.tag.startsWith('#')) {
      const n = pascal(el.tag)
      if (!COMPONENTS.has(n) && !declared.has(n) && !declared.has(el.tag)) errors.push(`template dòng ${el.line}: component <${el.tag}> không tồn tại (kiểm tra tên/thư mục trong app/components)`)
    }
    el.children.forEach(c => walkEl(c, inner))
  }
  root.children.forEach(c => walkEl(c, new Set()))
}

// ---------- chạy ----------
let bad = 0, files = 0
for (const f of walk(APP).filter(f => f.endsWith('.vue'))) {
  files++
  const src = fs.readFileSync(f, 'utf8')
  const errors = []
  const blocks = {}
  for (const m of src.matchAll(/<(template|script|style)([^>]*)>([\s\S]*?)<\/\1>/g)) { if (m[1] === 'template' && blocks.template) continue; blocks[m[1] + (m[2].includes('setup') ? '-setup' : '')] ||= { attrs: m[2], body: m[3], idx: m.index } }
  // template cấp cao nhất: lấy khối <template> đầu tiên khớp cân bằng
  const tStart = src.search(/^<template[^>]*>/m)
  let tBody = ''
  if (tStart >= 0) { const open = src.indexOf('>', tStart) + 1; const close = src.lastIndexOf('</template>'); tBody = src.slice(open, close) }
  const sc = blocks['script-setup']
  // tệp chỉ có <template> là hợp lệ
  if (sc && !/lang=["']ts["']/.test(sc.attrs)) errors.push('<script setup> nên dùng lang="ts"')
  const info = sc ? scriptInfo(sc.body, f) : { errors: [], declared: new Set(), refs: new Set() }
  errors.push(...info.errors)
  if (tBody) {
    const { root, errors: te } = parseTemplate(tBody)
    errors.push(...te)
    if (!te.length) checkTemplate(root, info.declared, info.refs, f, errors)
  }
  if (errors.length) { bad += errors.length; console.log(`\n✘ ${rel(f)}`); errors.forEach(e => console.log('   - ' + e)) }
}
console.log(`\n${files} tệp .vue — ${bad ? bad + ' vấn đề' : 'không phát hiện vấn đề'}`)
process.exit(bad ? 1 : 0)
