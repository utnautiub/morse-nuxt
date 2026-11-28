import { apiAs, expect, loginAs, S, test, timed, U } from '../fixtures'

test.describe('Bảng xếp hạng', () => {
  test('học viên: xếp hạng trung đội theo phút luyện, thấy "Hạng của bạn"', async ({ browser }) => {
    const hv = await loginAs(browser, 'hv1')
    await timed('tải bảng xếp hạng', 5000, async () => {
      await hv.page.goto('/leaderboard')
      await expect(hv.page.getByText('Hạng của bạn')).toBeVisible()
    })
    const rows = hv.page.locator('table.data-table tbody tr')
    await expect(rows).toHaveCount(3)                                  // hv1, hv2, hvmoi (TĐ1)
    await expect(hv.page.locator('tr.is-selected')).toContainText('Nguyễn Văn An')
    // Chính xác: An (95%) đứng trên Bảo (80%)
    await hv.page.getByRole('button', { name: /Chính xác/ }).click()
    await expect(rows.first()).toContainText('Nguyễn Văn An')
    // Phạm vi đại đội có cả TĐ2
    await hv.page.getByRole('radio', { name: 'Đại đội' }).click()
    await expect(rows.filter({ hasText: 'Lê Quốc Cường' })).toBeVisible()
    expect(hv.errors).toEqual([])
    await hv.ctx.close()
  })

  test('người tự học: mặc định ẩn tên, bật thì hiện', async ({ browser }) => {
    const me = await loginAs(browser, 'tudo')
    await me.page.goto('/leaderboard')
    await expect(me.page.getByText('Tên của bạn đang ẩn.')).toBeVisible()
    await me.page.getByRole('button', { name: 'Hiện tên của tôi' }).click()
    await expect(me.page.getByText('Tên của bạn đang hiện trên bảng xếp hạng.')).toBeVisible()
    await me.page.getByRole('button', { name: 'Ẩn tên của tôi' }).click()
    await expect(me.page.getByText('Tên của bạn đang ẩn.')).toBeVisible()
    await me.ctx.close()
  })

  test('cán bộ xem xếp hạng trong khu quản lý', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage/leaderboard')
    await expect(td.page.locator('table.data-table tbody tr', { hasText: U('hv1').full_name })).toBeVisible()
    await td.ctx.close()
  })
})

test.describe('Nhật ký thao tác', () => {
  test('đại đội thấy thao tác của cán bộ trung đội thuộc quyền; trung đội khác không thấy', async () => {
    const td = await apiAs('td1')
    const r = await td.call<{ exam: { id: string } }>('/api/manage/exams', { title: 'E2E nhật ký', mode: 'basic', speed: 15, unit_id: S().platoonIds[0], user_ids: [U('hv1').id] })
    const au = await (await apiAs('company')).call<{ target: string; actor: { username: string } | null }[]>('/api/manage/audit', {})
    expect(au.status).toBe(200)
    expect(au.data.some(x => x.target === 'E2E nhật ký' && x.actor?.username === 'e2e.td1')).toBe(true)
    const au2 = await (await apiAs('td2')).call<{ target: string }[]>('/api/manage/audit', {})
    expect(au2.data.some(x => x.target === 'E2E nhật ký')).toBe(false)
    await td.call('/api/manage/exams', { action: 'delete', id: r.data.exam.id })
  })

  test('quản trị xem nhật ký, mở chi tiết, tìm kiếm', async ({ browser }) => {
    const ad = await loginAs(browser, 'admin')
    await ad.page.goto('/manage/audit')
    await ad.page.getByPlaceholder(/Tìm người/).fill('E2E chấm điểm')
    const row = ad.page.locator('table.data-table tbody tr', { hasText: 'Giao bài kiểm tra' }).first()
    await expect(row).toBeVisible()
    await row.click()
    const dlg = ad.page.getByRole('dialog', { name: 'Chi tiết thao tác' })
    await expect(dlg.getByText('Nội dung thay đổi')).toBeVisible()
    await expect(dlg.getByText('Số học viên được giao')).toBeVisible()
    expect(ad.errors).toEqual([])
    await ad.ctx.close()
  })
})
