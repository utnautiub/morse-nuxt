import { apiAs, db, expect, login, loginAs, test, timed, U, watchErrors } from '../fixtures'

test.describe('Đăng nhập & tài khoản', () => {
  test('mỗi vai trò đăng nhập vào đúng trang', async ({ browser }) => {
    const cases: [string, RegExp][] = [['admin', /\/manage\/overview$/], ['company', /\/manage\/overview$/], ['td1', /\/manage\/overview$/], ['hv1', /\/account$/], ['tudo', /\/account$/]]
    for (const [key, where] of cases) {
      const { ctx, page, errors } = await timed(`đăng nhập ${key}`, 8000, () => loginAs(browser, key))
      await expect(page).toHaveURL(where)
      await expect(page.getByText(U(key).full_name).first()).toBeVisible()
      expect(errors, `lỗi trình duyệt khi ${key} đăng nhập`).toEqual([])
      await ctx.close()
    }
  })

  test('sai mật khẩu → báo lỗi rõ, không vào được', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel(/Tên đăng nhập hoặc email/).fill(U('hv1').username)
    await page.locator('#login-pw').fill('sai-mat-khau-123')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('học viên mới bị BẮT đổi mật khẩu, không vào trang khác được', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'hvnew')
    await expect(page.getByRole('heading', { name: 'Đổi mật khẩu để tiếp tục' })).toBeVisible()
    await page.goto('/code')
    await expect(page).toHaveURL(/\/account/)
    await expect(page.getByRole('heading', { name: 'Đổi mật khẩu để tiếp tục' })).toBeVisible()
    // Nút chỉ bật khi đủ điều kiện
    const btn = page.getByRole('button', { name: /Đổi mật khẩu và tiếp tục/ })
    await expect(btn).toBeDisabled()
    const next = 'Moi-' + Date.now()
    const inputs = page.locator('form input')
    await inputs.nth(0).fill(U('hvnew').password)
    await inputs.nth(1).fill(next)
    await inputs.nth(2).fill(next)
    await expect(btn).toBeEnabled()
    await btn.click()
    await expect(page.getByText(/Bạn có thể sử dụng hệ thống/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Đổi mật khẩu để tiếp tục' })).toHaveCount(0)
    const { data } = await db().from('profiles').select('must_change_password').eq('id', U('hvnew').id).single()
    expect(data?.must_change_password).toBe(false)
    // Phiên vẫn dùng được sau khi đổi mật khẩu (lỗi "phiên hết hạn" trước đây)
    await page.goto('/account')
    await expect(page.getByText(U('hvnew').full_name).first()).toBeVisible()
    await ctx.close()
  })

  test('đăng xuất xóa dữ liệu cá nhân khỏi máy', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'hv2')
    await page.getByRole('button', { name: 'Đăng xuất' }).first().click()
    await expect(page).toHaveURL(/\/$/)
    const owner = await page.evaluate(() => localStorage.getItem('morse:owner'))
    expect(owner).toBeNull()
    await page.goto('/account')
    await expect(page).toHaveURL(/\/login/)
    await ctx.close()
  })

  test('khách mở trang cần đăng nhập → chuyển tới đăng nhập', async ({ page }) => {
    const errors = watchErrors(page)
    for (const p of ['/account', '/manage', '/manage/accounts']) {
      await page.goto(p)
      await expect(page).toHaveURL(/\/login/)
    }
    await page.goto('/leaderboard')
    await expect(page.getByText('Đăng nhập để xem bảng xếp hạng')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('đổi họ tên trong hồ sơ được lưu', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'hv3')
    const field = page.getByLabel('Họ và tên')
    await field.fill('Lê Quốc Cường Mới')
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.getByText('Đã lưu hồ sơ.')).toBeVisible()
    const api = await apiAs('hv3')
    const { data } = await api.sb.from('profiles').select('full_name').eq('id', U('hv3').id).single()
    expect(data?.full_name).toBe('Lê Quốc Cường Mới')
    await api.sb.from('profiles').update({ full_name: 'Lê Quốc Cường' }).eq('id', U('hv3').id)
    await ctx.close()
  })

  test.afterAll(async () => { void login })
})
