// Công việc hằng ngày của cán bộ trung đội: chỉ tiêu luyện tập, báo cáo, quản lý bài kiểm tra đã giao, nhật ký.
import ExcelJS from 'exceljs'
import { apiAs, db, expect, loginAs, S, test, U } from '../fixtures'
import { COMPANY, PLATOONS } from '../setup/data'

test.describe('Cán bộ trung đội', () => {
  test('đặt chỉ tiêu luyện tập → bảng theo dõi chấm đạt/chưa đạt, học viên thấy ngay', async ({ browser }) => {
    const { error } = await db().from('units').select('target').limit(1)
    test.skip(!!error, 'CSDL chưa có cột units.target — chạy lại supabase/schema.sql')
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage')
    await td.page.getByRole('button', { name: /Đặt chỉ tiêu luyện tập/ }).click()
    const dlg = td.page.getByRole('dialog', { name: /Chỉ tiêu luyện tập/ })
    await dlg.getByRole('button', { name: '30', exact: true }).click()
    await dlg.getByRole('radio', { name: '≥ 90%' }).click()
    await dlg.getByLabel(/Lời nhắn/).fill('Luyện chữ số trước thứ Sáu')
    await dlg.getByRole('button', { name: 'Lưu chỉ tiêu' }).click()
    await expect(td.page.getByRole('button', { name: /Chỉ tiêu: 30 phút\/ngày · chính xác ≥ 90%/ })).toBeVisible()
    await expect(td.page.getByText('Đạt chỉ tiêu hôm nay')).toBeVisible()
    await expect(td.page.locator('tr', { hasText: 'Nguyễn Văn An' })).toContainText('/30 ph')

    const hv = await loginAs(browser, 'hv1')
    await hv.page.goto('/account')
    const card = hv.page.getByRole('region', { name: 'Chỉ tiêu luyện tập của trung đội' })
    await expect(card).toContainText(`Chỉ tiêu của ${PLATOONS[0]}`)
    await expect(card).toContainText('30 phút/ngày')
    await expect(card).toContainText('Luyện chữ số trước thứ Sáu')
    // Học viên không đặt được chỉ tiêu; trung đội khác không đặt hộ được
    expect((await (await apiAs('hv1')).call('/api/manage/units', { action: 'target', id: S().platoonIds[0], target: { min: 5 } })).status).toBe(403)
    expect((await (await apiAs('td2')).call('/api/manage/units', { action: 'target', id: S().platoonIds[0], target: { min: 5 } })).status).toBe(403)
    expect(td.errors).toEqual([]); expect(hv.errors).toEqual([])
    await td.ctx.close(); await hv.ctx.close()
  })

  test('tổng quan: chỉ số tuần, xu hướng, cần chú ý; đại đội có so sánh trung đội', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage/overview')
    await expect(td.page.getByRole('heading', { name: 'Tổng quan đơn vị' })).toBeVisible()
    const tiles = td.page.getByTestId('overview-tiles')
    await expect(tiles).toContainText('Học viên')
    const { count: c1 } = await db().from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('disabled', false).eq('unit_id', S().platoonIds[0])
    await expect(tiles.locator('> div').first()).toContainText(String(c1))
    await expect(td.page.getByRole('heading', { name: 'Phút luyện trung bình mỗi người' })).toBeVisible()
    // Học viên chưa luyện buổi nào → cần chú ý
    const att = td.page.getByTestId('overview-attention')
    await expect(att.getByRole('link', { name: /Phạm Học Viên Mới/ })).toContainText('Chưa luyện buổi nào')
    await att.getByRole('link', { name: /Phạm Học Viên Mới/ }).click()
    await expect(td.page).toHaveURL(/\/manage\/student\//)
    expect(td.errors).toEqual([])
    await td.ctx.close()

    const dd = await loginAs(browser, 'company')
    await dd.page.goto('/manage/overview')
    await expect(dd.page.getByText('So sánh các trung đội')).toBeVisible()
    await expect(dd.page.getByTitle(PLATOONS[1]!)).toBeVisible()                        // hàng so sánh trung đội
    // Số học viên = mọi học viên (chưa khóa) của 2 trung đội trong đại đội (các kịch bản trước có thể đã thêm người)
    const { count } = await db().from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student').eq('disabled', false).in('unit_id', S().platoonIds)
    await expect(dd.page.getByTestId('overview-tiles').locator('> div').first()).toContainText(String(count))
    expect(dd.errors).toEqual([])
    await dd.ctx.close()
  })

  test('tổng quan đúng cấp: tiểu đoàn xem các đại đội, bấm vào đại đội xem các trung đội', async ({ browser }) => {
    const ad = await loginAs(browser, 'admin')
    await ad.page.goto('/manage/overview')
    await expect(ad.page.getByText('So sánh các đại đội')).toBeVisible()
    await expect(ad.page.getByText('Đại đội cần chú ý')).toBeVisible()
    await expect(ad.page.getByText('Nổi bật tuần này')).toHaveCount(0)            // tiểu đoàn không xem tới từng học viên
    await expect(ad.page.getByText('Học viên cần chú ý')).toHaveCount(0)
    await ad.page.getByRole('button', { name: COMPANY, exact: true }).click()      // mở xem một đại đội
    await expect(ad.page.getByText('So sánh các trung đội')).toBeVisible()
    await expect(ad.page.getByText('Trung đội cần chú ý')).toBeVisible()
    await expect(ad.page).toHaveURL(/unit=c%3A|unit=c:/)
    expect(ad.errors).toEqual([])
    await ad.ctx.close()
  })

  test('xuất báo cáo tình hình luyện tập ra Excel', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage')
    await expect(td.page.locator('tr', { hasText: 'Nguyễn Văn An' })).toBeVisible()
    const [dl] = await Promise.all([td.page.waitForEvent('download'), td.page.getByRole('button', { name: 'Xuất báo cáo' }).click()])
    expect(dl.suggestedFilename()).toMatch(/^bao-cao-luyen-tap-.*\.xlsx$/)
    const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(await dl.path())
    const text = JSON.stringify(wb.worksheets[0]!.getSheetValues())
    expect(text).toContain('Nguyễn Văn An')
    expect(text).toContain('Trần Minh Bảo')
    expect(text).not.toContain('Lê Quốc Cường')                      // TĐ2 không lẫn vào
    await td.ctx.close()
  })

  test('bài đã giao: giao thêm, cho làm lại, đóng → mở lại, xóa bài giao nhầm', async ({ browser }) => {
    const api = await apiAs('td1')
    const made = await api.call<{ exam: { id: string } }>('/api/manage/exams', { title: 'E2E quản lý bài', mode: 'basic', speed: 15, unit_id: S().platoonIds[0], user_ids: [U('hv1').id] })
    expect(made.status).toBe(200)
    const examId = made.data.exam.id
    // Học viên nộp bài
    const { data: asg } = await db().from('exam_assignments').select('id').eq('exam_id', examId).single()
    const hv = await apiAs('hv1')
    const st = await hv.call<{ letters: string[]; digits: string[] }>('/api/exams/start', { assignment_id: asg!.id })
    await hv.call('/api/exams/submit', { assignment_id: asg!.id, letters: st.data.letters, digits: st.data.digits, response_ms: [], blur_count: 0, duration_s: 60 })

    const td = await loginAs(browser, 'td1')
    await td.page.goto(`/manage/exams/${examId}`)
    await expect(td.page.locator('tr', { hasText: 'Nguyễn Văn An' })).toContainText('10.0')
    // Giao thêm cho Bảo
    await td.page.getByRole('button', { name: 'Giao thêm' }).click()
    const add = td.page.getByRole('dialog', { name: 'Giao thêm bài kiểm tra' })
    await expect(add.getByText('Nguyễn Văn An')).toHaveCount(0)            // đã được giao thì không hiện
    for (const name of ['Trần Minh Bảo', 'Phạm Học Viên Mới']) {
      const box = add.getByRole('checkbox', { name: `Chọn ${name}` })
      if (await box.getAttribute('aria-checked') !== (name === 'Trần Minh Bảo' ? 'true' : 'false')) await box.click()
    }
    await add.getByRole('button', { name: 'Giao cho 1 người' }).click()
    await expect(td.page.locator('tr', { hasText: 'Trần Minh Bảo' })).toContainText('Chưa làm')
    // Cho An làm lại
    await td.page.getByRole('button', { name: 'Cho Nguyễn Văn An làm lại' }).click()
    await td.page.locator('.system-dialog-panel').getByRole('button', { name: 'Cho làm lại' }).click()
    await expect(td.page.locator('tr', { hasText: 'Nguyễn Văn An' })).toContainText('Chưa làm')
    // Đóng → mở lại
    await td.page.getByRole('button', { name: 'Đóng bài', exact: true }).click()
    await td.page.getByRole('button', { name: 'Đóng bài & chấm' }).click()
    await expect(td.page.getByRole('button', { name: 'Mở lại' })).toBeVisible()
    await expect(td.page.getByRole('button', { name: 'Giao thêm' })).toHaveCount(0)
    await td.page.getByRole('button', { name: 'Mở lại' }).click()
    await td.page.locator('.system-dialog-panel').getByRole('button', { name: 'Mở lại' }).click()
    await expect(td.page.getByRole('button', { name: 'Đóng bài', exact: true })).toBeVisible()
    // Trung đội khác không đụng được bài này
    const td2 = await apiAs('td2')
    expect((await td2.call('/api/manage/exams', { action: 'delete', id: examId })).status).toBe(404)
    expect((await td2.call('/api/manage/exams', { action: 'retake', assignment_id: asg!.id })).status).toBe(404)
    // Xóa bài
    await td.page.getByRole('button', { name: 'Xóa bài' }).click()
    await td.page.locator('.system-dialog-panel').getByRole('button', { name: 'Xóa bài' }).click()
    await td.page.waitForURL(/\/manage\/exams$/)
    await expect(td.page.getByRole('link', { name: 'E2E quản lý bài' })).toHaveCount(0)
    const { data: gone } = await db().from('exams').select('id').eq('id', examId)
    expect(gone ?? []).toHaveLength(0)
    expect(td.errors).toEqual([])
    await td.ctx.close()
  })

  test('nhật ký: trung đội xem thao tác của chính mình', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage/audit')
    await expect(td.page.locator('table.data-table tbody tr', { hasText: 'Xóa bài kiểm tra' }).first()).toBeVisible()
    const actors = await td.page.locator('table.data-table tbody tr td:nth-child(2)').allInnerTexts()
    expect(actors.every(a => a.includes(U('td1').full_name) || a.includes('e2e.td1'))).toBe(true)
    await td.ctx.close()
  })
})
