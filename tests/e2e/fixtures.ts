// Hàm dùng chung cho các kịch bản E2E.
import { test as base, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { admin, env, readState, type State, type TestUser } from './setup/data'

export { expect }
export const S = (): State => readState()
export const U = (key: string): TestUser => { const u = readState().users[key]; if (!u) throw new Error(`Không có tài khoản test "${key}"`); return u }
export const db = admin

/**
 * Ghi lại lỗi phía trình duyệt để mỗi kịch bản tự khẳng định "không có lỗi".
 * Bỏ qua lỗi mạng chủ ý (401/403/404/409/410 do test cố tình gọi sai quyền) và tài nguyên phụ (favicon, analytics).
 */
export function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(`[pageerror] ${e.message}`))
  page.on('console', m => {
    if (m.type() !== 'error') return
    const t = m.text()
    if (/Failed to load resource|favicon|_vercel|net::ERR_ABORTED|status of 4(01|03|04|09|10)/.test(t)) return
    errors.push(`[console] ${t.slice(0, 300)}`)
  })
  page.on('response', r => { if (r.status() >= 500) errors.push(`[http ${r.status()}] ${r.url()}`) })
  return errors
}

/** Đăng nhập một vai trò trong một context riêng (mỗi người dùng một "máy"). */
export async function loginAs(browser: Browser, key: string, opts: { viewport?: { width: number; height: number } } = {}): Promise<{ ctx: BrowserContext; page: Page; errors: string[] }> {
  const ctx = await browser.newContext(opts.viewport ? { viewport: opts.viewport } : {})
  const page = await ctx.newPage()
  const errors = watchErrors(page)
  await login(page, key)
  return { ctx, page, errors }
}
export async function login(page: Page, key: string) {
  const u = U(key)
  await page.goto('/login')
  await page.getByLabel(/Tên đăng nhập hoặc email/).fill(u.role === 'independent' ? u.email : u.username)
  await page.locator('#login-pw').fill(u.password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.waitForURL(url => !url.pathname.startsWith('/login'), { timeout: 20_000 })
  // Máy mới có dữ liệu khách → hộp thoại hỏi gộp; test chọn "Bỏ qua".
  const skip = page.getByRole('button', { name: 'Bỏ qua' })
  if (await skip.isVisible().catch(() => false)) await skip.click()
}

/** Gọi API server bằng token của tài khoản test. */
export async function apiAs(key: string) {
  const u = U(key)
  const sb = createClient(env().url, env().anon, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await sb.auth.signInWithPassword({ email: u.email, password: u.password })
  if (error || !data.session) throw new Error(`Đăng nhập API ${key}: ${error?.message}`)
  const token = data.session.access_token
  const base = process.env.E2E_BASE_URL?.replace(/\/$/, '') || `http://localhost:${process.env.E2E_PORT || 3457}`
  return {
    sb, token, user: u,
    async call<T = Record<string, unknown>>(path: string, body: unknown = {}): Promise<{ status: number; data: T }> {
      const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
      return { status: r.status, data: await r.json().catch(() => ({})) as T }
    },
  }
}

/** Đo thời gian (ms) một thao tác; ghi vào báo cáo và cảnh báo nếu chậm. */
export async function timed<T>(label: string, budgetMs: number, fn: () => Promise<T>): Promise<T> {
  const t = Date.now()
  const out = await fn()
  const ms = Date.now() - t
  test.info().annotations.push({ type: ms > budgetMs ? '⚠ CHẬM' : 'thời gian', description: `${label}: ${ms} ms (ngân sách ${budgetMs} ms)` })
  expect.soft(ms, `${label} chậm hơn ngân sách`).toBeLessThanOrEqual(budgetMs)
  return out
}

/** Trang không bị tràn ngang (lỗi bố cục phổ biến trên điện thoại). */
export async function expectNoHorizontalOverflow(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect.soft(over, 'Trang bị tràn ngang').toBeLessThanOrEqual(1)
}

/**
 * Các phần tử trên thanh trên cùng có đè lên nhau không (chữ chồng chữ khi thiếu chỗ).
 * Trả danh sách cặp bị chồng, VD ["Huấn luyện ↔ 15 chữ/phút"].
 */
export async function headerOverlaps(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const header = document.querySelector('header.site-header')
    if (!header) return []
    const items = [...header.querySelectorAll<HTMLElement>('a, button, .font-mono, .brand-copy')]
      .filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[role="menu"], [role="dialog"], .header-popover') })
    const name = (el: HTMLElement) => (el.getAttribute('aria-label') || el.innerText || el.className).trim().replace(/\s+/g, ' ').slice(0, 30)
    const out: string[] = []
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i]!, b = items[j]!
      if (a.contains(b) || b.contains(a)) continue
      const r = a.getBoundingClientRect(), q = b.getBoundingClientRect()
      const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top)
      if (w > 2 && h > 2) out.push(`${name(a)} ↔ ${name(b)}`)
    }
    return out
  })
}

export const test = base
