// Mất mạng: ứng dụng vẫn dùng được (mọi trang đã có mã trên máy), vẫn giữ đăng nhập, có thông báo — không hiện "500".
import { expect, loginAs, test } from '../fixtures'

test.setTimeout(180_000)
const CASES = [
  { role: 'hv1', start: '/account', home: /Tài khoản|Tiến bộ/, pages: ['/learn', '/code', '/train/koch', '/train/speed', '/exam', '/exam/basic', '/progress', '/settings', '/plans', '/send', '/write', '/audio', '/chat', '/leaderboard', '/account'] },
  { role: 'td1', start: '/manage/overview', home: /Tổng quan/, pages: ['/manage', '/manage/exams', '/manage/accounts', '/manage/leaderboard', '/manage/audit', '/manage/overview'] },
]
for (const c of CASES) {
  test(`mất mạng: ${c.role} vẫn dùng được, giữ đăng nhập, có thông báo`, async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, c.role)
    await page.goto(c.start); await page.waitForLoadState('networkidle')
    // chờ service worker tải xong mã ứng dụng về máy
    // (waitForFunction KHÔNG chờ hàm async — Promise luôn "đúng" — nên tự lặp trong trang)
    expect(await page.evaluate(async () => {
      for (let i = 0; i < 120; i++) {
        if ((await navigator.serviceWorker.getRegistration())?.active?.state === 'activated' && navigator.serviceWorker.controller) return true
        await new Promise(r => setTimeout(r, 500))
      }
      return false
    }), 'service worker đã kích hoạt và quản lý trang').toBe(true)
    await ctx.setOffline(true)
    await expect(page.getByText('Mất kết nối mạng.').first()).toBeVisible()
    const bad: string[] = []
    for (const p of c.pages) {
      await page.evaluate((to) => (document.querySelector('#__nuxt') as unknown as { __vue_app__: { config: { globalProperties: { $router: { push: (x: string) => Promise<unknown> } } } } }).__vue_app__.config.globalProperties.$router.push(to), p).catch(() => {})
      await page.waitForTimeout(1000)
      const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
      if (/\b500\b|dynamically imported|Internal Server/i.test(t)) bad.push(`${p}: ${t.slice(0, 120)}`)
    }
    expect(bad, 'trang lỗi khi mất mạng').toEqual([])
    // Tải lại khi mất mạng: vẫn mở được và VẪN ĐĂNG NHẬP
    await page.reload()
    await expect(page.getByText('Mất kết nối mạng.').first()).toBeVisible({ timeout: 15_000 })
    await expect(page.locator('header a[href="/login"]')).toHaveCount(0, { timeout: 10_000 })
    if (c.role === 'td1') await expect(page.getByRole('navigation', { name: 'Điều hướng chính' }).getByText('Tổng quan')).toBeVisible()
    await ctx.close()
  })
}
