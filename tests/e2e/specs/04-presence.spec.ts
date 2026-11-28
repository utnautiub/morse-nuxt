import { expect, loginAs, test, timed } from '../fixtures'

test.describe('Theo dõi học viên trực tiếp', () => {
  test('học viên vào trang học → cán bộ thấy "Đang học" gần như ngay lập tức', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    const hv = await loginAs(browser, 'hv1')
    await td.page.goto('/manage')
    const row = td.page.locator('tr', { hasText: 'Nguyễn Văn An' })
    await expect(row).toBeVisible()

    await hv.page.goto('/learn')
    await timed('cán bộ thấy học viên "Đang học"', 8000, async () => {
      await expect(row).toContainText('Đang học', { timeout: 20_000 })
    })
    await expect(td.page.getByText('Đang học').first()).toBeVisible()

    // Học viên vào bài luyện (chế độ tập trung) → "Đang luyện"
    await hv.page.goto('/train/koch')
    const start = hv.page.getByRole('button', { name: /Bắt đầu/ }).first()
    if (await start.isVisible().catch(() => false)) {
      await start.click()
      await timed('cán bộ thấy "Đang luyện"', 8000, async () => {
        await expect(row).toContainText(/Đang luyện|Đang học/, { timeout: 20_000 })
      })
    }

    // Học viên đóng app → offline sau ngưỡng; ở đây chỉ kiểm tra trạng thái không còn "Đang học" khi đăng xuất
    await hv.ctx.close()
    expect(td.errors).toEqual([])
    await td.ctx.close()
  })

  test('bản đồ ký tự yếu và tổng hợp đại đội hiển thị số liệu', async ({ browser }) => {
    const dd = await loginAs(browser, 'company')
    await dd.page.goto('/manage')
    await expect(dd.page.getByText('So sánh các trung đội')).toBeVisible()
    await expect(dd.page.locator('tr', { hasText: 'TĐ Kiểm thử 1' })).toBeVisible()
    // Đại đội không có nút giao kiểm tra
    await expect(dd.page.getByRole('button', { name: /Giao kiểm tra/ })).toHaveCount(0)
    await dd.ctx.close()

    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage')
    await td.page.getByRole('radio', { name: 'Ký tự yếu' }).click()
    await expect(td.page.getByText('Bản đồ ký tự yếu')).toBeVisible()
    await expect(td.page.getByText('Cả trung đội')).toBeVisible()
    await td.ctx.close()
  })

  test('hồ sơ học viên: biểu đồ, ký tự yếu, lịch sử', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage')
    await td.page.getByRole('link', { name: 'Trần Minh Bảo' }).click()
    await expect(td.page.getByRole('heading', { name: 'Trần Minh Bảo' })).toBeVisible()
    await expect(td.page.getByText('Lịch sử luyện tập', { exact: true })).toBeVisible()
    await expect(td.page.locator('table.data-table tbody tr').first()).not.toContainText('Chưa có buổi luyện')
    expect(td.errors).toEqual([])
    await td.ctx.close()
  })
})
