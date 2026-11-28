// Rà soát giao diện: mọi trang × vai trò × máy tính/điện thoại. Bắt lỗi JS, tràn ngang, tải chậm; chụp ảnh vào .gallery/.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { db, expect, expectNoHorizontalOverflow, headerOverlaps, loginAs, S, test, U } from '../fixtures'

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.gallery')
const PAGES: Record<string, string[]> = {
  guest: ['/', '/login', '/login?tab=register', '/login?tab=forgot', '/leaderboard', '/code', '/learn', '/progress', '/exam'],
  hv1: ['/account', '/progress', '/leaderboard', '/learn', '/train/koch', '/exam'],
  tudo: ['/account', '/progress', '/leaderboard'],
  td1: ['/manage/overview', '/manage', '/manage?view=heat', '/manage/exams', '/manage/exams/:exam', '/manage/student/:hv1', '/manage/accounts', '/manage/leaderboard', '/manage/audit', '/account'],
  company: ['/manage/overview', '/manage', '/manage?unit=:p1', '/manage/accounts', '/manage/exams', '/manage/leaderboard', '/manage/audit', '/account'],
  admin: ['/manage/overview', '/manage', '/manage?unit=:company', '/manage/accounts', '/manage/audit', '/manage/exams', '/account'],
}
// Nhiều cỡ màn hình: điện thoại, máy tính bảng dọc, laptop nhỏ (ngưỡng đổi thanh điều hướng), máy tính, màn hình rộng
const VIEWPORTS = {
  desktop: { width: 1366, height: 860 }, mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 }, laptop: { width: 1024, height: 768 }, wide: { width: 1536, height: 900 },
}
const LOAD_BUDGET = 3500
const shots: { role: string; vp: string; path: string; file: string; ms: number; overflow: number; errors: string[]; overlaps: string[] }[] = []

// Không dùng 'serial': một trang chậm vì mạng không được chặn các ca rà soát còn lại (workers = 1 nên vẫn chạy tuần tự).
test.beforeAll(() => { fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }) })

for (const [role, pages] of Object.entries(PAGES)) {
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    test(`giao diện ${role} · ${vp}`, async ({ browser }) => {
      const s = role === 'guest'
        ? await (async () => { const ctx = await browser.newContext({ viewport: size }); const page = await ctx.newPage(); const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); return { ctx, page, errors } })()
        : await loginAs(browser, role, { viewport: size })
      // Ẩn thanh "Cài ứng dụng" để ảnh gọn
      await s.page.addInitScript(() => { try { localStorage.setItem('morse:dismiss-install', '1') } catch { /* */ } })
      // Đường dẫn có tham số (id thật trong dữ liệu test)
      const { data: ex } = await db().from('exams').select('id').in('unit_id', S().platoonIds).order('created_at', { ascending: false }).limit(1)
      const params: Record<string, string> = { ':exam': ex?.[0]?.id ?? '', ':hv1': U('hv1').id, ':p1': S().platoonIds[0]!, ':company': `c:${S().companyId}` }
      const resolved = pages.map(p => p.replace(/:\w+/g, k => params[k] ?? k)).filter(p => !p.endsWith('/'))
      for (const p of resolved) {
        s.errors.length = 0
        const t = Date.now()
        await s.page.goto(p, { waitUntil: 'domcontentloaded' })
        // Thời gian "người dùng thấy nội dung": khung trang đã dựng + mọi khung chờ (skeleton) đã biến mất.
        await s.page.locator('main h1').first().waitFor({ timeout: 10_000 }).catch(() => {})
        await s.page.waitForFunction(() => !document.querySelector('.animate-pulse.rounded.bg-muted, [aria-busy="true"]'), undefined, { timeout: 10_000 }).catch(() => {})
        const ms = Date.now() - t
        // Chụp ảnh khi mạng đã yên (tối đa 5 giây; request chạy nền lâu không tính là trang chậm)
        await s.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
        const overflow = await s.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        const label = pages[resolved.indexOf(p)] ?? p
        const file = `${role}-${vp}-${label.replace(/[/?=&:]+/g, '_').replace(/^_|_$/g, '') || 'home'}.png`
        await s.page.screenshot({ path: path.join(OUT, file), fullPage: true })
        const overlaps = await headerOverlaps(s.page)
        shots.push({ role, vp, path: p, file, ms, overflow, errors: [...s.errors], overlaps })
        await expectNoHorizontalOverflow(s.page)
        expect.soft(overlaps, `chữ đè nhau trên thanh trên cùng ở ${p}`).toEqual([])
        expect.soft(s.errors, `lỗi JS ở ${p}`).toEqual([])
        expect.soft(ms, `${p} tải chậm (${ms} ms)`).toBeLessThanOrEqual(LOAD_BUDGET)
      }
      await s.ctx.close()
    })
  }
}

test.afterAll(() => {
  const esc = (x: string) => x.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  const cards = shots.map(s => `
    <figure class="${s.vp}${s.overflow > 1 || s.errors.length || s.overlaps.length || s.ms > LOAD_BUDGET ? ' bad' : ''}">
      <a href="${s.file}" target="_blank"><img loading="lazy" src="${s.file}"></a>
      <figcaption><b>${esc(s.role)}</b> · ${s.vp} · <code>${esc(s.path)}</code><br>
        <span class="${s.ms > LOAD_BUDGET ? 'warn' : ''}">${s.ms} ms</span>${s.overflow > 1 ? ` · <span class="warn">tràn ngang ${s.overflow}px</span>` : ''}${s.errors.length ? ` · <span class="warn">${s.errors.length} lỗi JS</span>` : ''}${s.overlaps.length ? ` · <span class="warn">đè chữ: ${esc(s.overlaps.join('; '))}</span>` : ''}</figcaption>
    </figure>`).join('')
  fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Rà soát giao diện Morse</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;background:#faf7f0;color:#222}h1{margin:0 0 4px}p{color:#666}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}figure{margin:0;background:#fff;border:1px solid #e5dccb;border-radius:10px;overflow:hidden}
figure.bad{border:2px solid #c0392b}img{width:100%;height:260px;object-fit:cover;object-position:top;display:block;border-bottom:1px solid #eee}
figure.mobile img{object-fit:contain;background:#f1ece0}figcaption{font-size:12px;padding:8px 10px;line-height:1.5}.warn{color:#c0392b;font-weight:600}</style>
<h1>Rà soát giao diện</h1><p>${shots.length} ảnh · ${new Date().toLocaleString('vi-VN')} · viền đỏ = có vấn đề (tải &gt; ${LOAD_BUDGET} ms, tràn ngang, lỗi JS)</p>
<div class="grid">${cards}</div>`)
})

// Cỡ chữ lớn nhất (120%) trên các bề rộng hay gặp: thanh trên cùng phải tự thu gọn, không đè chữ, không tràn ngang
test.describe('cỡ chữ lớn', () => {
  for (const width of [1024, 1180, 1280, 1440, 1536]) {
    test(`thanh trên cùng · cỡ chữ 120% · rộng ${width}`, async ({ browser }) => {
      for (const role of ['guest', 'hv1', 'td1']) {
        const s = role === 'guest'
          ? await (async () => { const ctx = await browser.newContext({ viewport: { width, height: 800 } }); const page = await ctx.newPage(); return { ctx, page } })()
          : await loginAs(browser, role, { viewport: { width, height: 800 } })
        await s.page.addInitScript(() => { try { localStorage.setItem('morse:dismiss-install', '1'); localStorage.setItem('morse:font-scale', '1.2') } catch { /* */ } })
        await s.page.goto(role === 'td1' ? '/manage' : '/learn')
        await s.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
        await s.page.waitForTimeout(300)
        expect.soft(await headerOverlaps(s.page), `${role} · ${width}px · 120%`).toEqual([])
        await expectNoHorizontalOverflow(s.page)
        await s.ctx.close()
      }
    })
  }
})
