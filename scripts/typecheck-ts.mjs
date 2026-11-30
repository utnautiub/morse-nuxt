// Kiểm tra kiểu (tsc strict) cho các tệp .ts của app/ — gồm cả composables, stores, config, plugins — khi CHƯA cài Nuxt.
// Sinh khai báo tự động import từ chính mã nguồn, dùng khai báo Vue/Pinia tối thiểu ở scripts/stubs.
//   node scripts/typecheck-ts.mjs
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const APP = path.join(ROOT, 'app')
const walk = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); f.isDirectory() ? walk(p, out) : out.push(p) } return out }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'morse-tc-'))

// tên tự động import → "typeof import('<tệp>')['<tên>']"
const lines = ['export {}', 'declare global {']
const seen = new Set()
const add = (name, file) => { if (seen.has(name)) return; seen.add(name); lines.push(`  const ${name}: typeof import('${file.replace(/\.ts$/, '').replace(/\\/g, '/')}')['${name}']`) }
const VUE = 'ref shallowRef computed reactive watch onMounted onBeforeUnmount onScopeDispose nextTick toRaw useId'.split(' ')
VUE.forEach(n => { seen.add(n); lines.push(`  const ${n}: typeof import('vue')['${n}']`) })
lines.push('  type Ref<T = any> = import("vue").Ref<T>')
lines.push('  const defineStore: typeof import("pinia")["defineStore"]')
lines.push('  const useNuxtApp: () => any', '  const useState: <T>(key: string, init: () => T) => import("vue").Ref<T>', '  const navigateTo: (p: string) => any', '  const defineNuxtPlugin: (x: any) => any', '  const useRoute: () => any', '  const useHead: (x: any) => void', '  const useRuntimeConfig: () => any', '  const $fetch: any', '  const useRouter: () => any', '  const showError: (e: any) => any')
for (const dir of ['composables', 'stores']) for (const f of walk(path.join(APP, dir)).filter(f => f.endsWith('.ts')))
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) add(m[1], f)
for (const f of fs.readdirSync(path.join(APP, 'utils')).filter(f => f.endsWith('.ts'))) for (const m of fs.readFileSync(path.join(APP, 'utils', f), 'utf8').matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) add(m[1], path.join(APP, 'utils', f))
for (const d of fs.readdirSync(path.join(APP, 'utils'), { withFileTypes: true }).filter(d => d.isDirectory())) {
  const idx = path.join(APP, 'utils', d.name, 'index.ts')
  const names = new Set()
  const scan = (file) => { const src = fs.readFileSync(file, 'utf8'); for (const m of src.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]); for (const m of src.matchAll(/^export\s+\*\s+from\s+'(\.[^']+)'/gm)) { const t = path.resolve(path.dirname(file), m[1]) + '.ts'; if (fs.existsSync(t)) scan(t) } }
  scan(idx); names.forEach(n => add(n, idx))
}
lines.push('}')
fs.writeFileSync(path.join(tmp, 'auto-imports.d.ts'), lines.join('\n'))
const files = [
  path.join(tmp, 'auto-imports.d.ts'), path.join(ROOT, 'scripts/stubs/vue-pinia-nuxt.d.ts'),
  ...['types', 'utils', 'composables', 'stores', 'config', 'plugins', 'content'].flatMap(d => walk(path.join(APP, d)).filter(f => f.endsWith('.ts'))),
]
// Keep the repository's dependency-free strict check useful before npm install;
// after installing the package, TypeScript uses the upstream declarations instead.
if (!fs.existsSync(path.join(ROOT, 'node_modules/@breezystack/lamejs/package.json'))) {
  files.push(path.join(ROOT, 'scripts/stubs/lamejs.d.ts'))
}
fs.writeFileSync(path.join(tmp, 'tsconfig.json'), JSON.stringify({
  compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', lib: ['ES2022', 'DOM', 'DOM.Iterable'], strict: true, noEmit: true, skipLibCheck: true, types: [], isolatedModules: true,
    paths: { '~/*': [APP + '/*'], '@/*': [APP + '/*'] } },
  files,
}, null, 2))
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')
const r = spawnSync(process.execPath, [tsc, '-p', path.join(tmp, 'tsconfig.json')], { encoding: 'utf8' })
process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || '')
console.log(r.status === 0 ? `tsc strict: OK (${files.length - 2} tệp .ts)` : 'tsc strict: CÓ LỖI')
process.exit(r.status ?? 1)
