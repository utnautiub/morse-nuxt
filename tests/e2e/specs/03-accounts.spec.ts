import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import ExcelJS from 'exceljs'
import { db, expect, loginAs, S, test, timed } from '../fixtures'
import { COMPANY, PLATOONS } from '../setup/data'

test.describe('Quản lý tài khoản', () => {
  test('tiểu đoàn: thấy các đại đội, mặc định chỉ danh sách cán bộ đại đội', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'admin')
    await page.goto('/manage/accounts')
    await expect(page.getByRole('heading', { name: 'Đại đội và cán bộ' })).toBeVisible()
    await expect(page.getByText(COMPANY).first()).toBeVisible()
    const table = page.locator('table.data-table tbody')
    await expect(table.locator('tr', { hasText: 'e2e.daidoi' })).toBeVisible()
    await expect(table.getByText('Nguyễn Văn An')).toHaveCount(0)          // học viên không hiện mặc định
    // Thêm tài khoản: mặc định là cán bộ đại đội
    await page.getByRole('button', { name: 'Thêm tài khoản' }).click()
    await expect(page.getByRole('dialog').getByRole('radio', { name: 'Cán bộ đại đội' })).toHaveAttribute('aria-checked', 'true')
    await page.keyboard.press('Escape')
    expect(errors).toEqual([])
    await ctx.close()
  })

  test('tiểu đoàn tạo đại đội rồi lập luôn nhiều trung đội trong một lần', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'admin')
    await page.goto('/manage/accounts')
    const sys = page.locator('.system-dialog-panel')
    await page.getByRole('button', { name: 'Đại đội', exact: true }).click()
    await sys.getByRole('textbox').fill('ĐĐ E2E tạm')
    await sys.getByRole('button', { name: 'Thêm' }).click()
    // Được hỏi lập trung đội ngay
    await sys.getByRole('button', { name: 'Thêm trung đội' }).click()
    await sys.getByRole('textbox').fill('TĐ E2E A, TĐ E2E B')
    await sys.getByRole('button', { name: 'Thêm' }).click()
    await expect(page.getByText('Đã thêm 2 trung đội vào ĐĐ E2E tạm.')).toBeVisible()
    const card = page.locator('div.group', { hasText: 'ĐĐ E2E tạm' }).first()
    await expect(card).toContainText('2 trung đội')
    await expect(card).toContainText('TĐ E2E A')
    await expect(card).toContainText('TĐ E2E B')
    // Thêm tiếp bằng nút trên thẻ
    await card.getByRole('button', { name: 'Thêm trung đội vào ĐĐ E2E tạm' }).click()
    await sys.getByRole('textbox').fill('TĐ E2E C')
    await sys.getByRole('button', { name: 'Thêm' }).click()
    await expect(card).toContainText('3 trung đội')
    // Dọn
    const { data: c } = await db().from('units').select('id').eq('name', 'ĐĐ E2E tạm').single()
    await db().from('units').delete().eq('parent_id', c!.id)
    await db().from('units').delete().eq('id', c!.id)
    expect(errors).toEqual([])
    await ctx.close()
  })

  test('đại đội thêm một tài khoản: chỉ cần họ tên → tự tạo tên đăng nhập + mật khẩu', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'company')
    await timed('mở trang Tài khoản', 4000, async () => {
      await page.goto('/manage/accounts')
      await expect(page.getByText('Danh sách tài khoản')).toBeVisible()
    })
    await page.getByRole('button', { name: 'Thêm tài khoản' }).click()
    const dlg = page.getByRole('dialog')
    await dlg.getByLabel('Họ và tên').fill('Đỗ Thị Hoa')
    await expect(dlg.getByPlaceholder('hoadt')).toBeVisible()          // gợi ý tên đăng nhập tự tạo
    // chọn trung đội test
    await dlg.getByRole('combobox').last().click()
    await page.getByRole('option', { name: new RegExp(PLATOONS[1]!) }).click()
    await dlg.getByRole('button', { name: 'Tạo tài khoản' }).click()
    const shown = page.getByRole('dialog', { name: 'Đã tạo tài khoản' })
    await expect(shown.getByTestId('cred-username')).toHaveText(/^hoadt\d*$/)
    await expect(shown.getByTestId('cred-password')).toHaveText(/\S{8,}/)
    await shown.getByRole('button', { name: 'Đã hiểu' }).click()
    const { data } = await db().from('profiles').select('username, role, unit_id, must_change_password').eq('full_name', 'Đỗ Thị Hoa').eq('unit_id', S().platoonIds[1]).single()
    expect(data?.username).toMatch(/^hoadt\d*$/)
    expect(data?.must_change_password).toBe(true)
    expect(errors).toEqual([])
    await ctx.close()
  })

  test('đại đội nhập Excel: điền họ tên + đơn vị → tạo hàng loạt, tự tải file mật khẩu, xem lại được', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'company')
    await page.goto('/manage/accounts')
    // Tạo file như cán bộ điền vào file mẫu
    const label = `${PLATOONS[1]} · ${COMPANY}`
    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Danh sách')
    ws.addRow(['STT', 'Họ và tên', 'Đơn vị', 'Tên đăng nhập (tùy chọn)', 'Kiểm tra'])
    ws.addRow([1, 'Vũ Thành Giang', label, '', ''])
    ws.addRow([2, 'Đặng Hữu Hải', label, '', ''])
    ws.addRow([3, 'Ngô Quang Nam', label, '', ''])
    const file = path.join(os.tmpdir(), `e2e-import-${Date.now()}.xlsx`)
    fs.writeFileSync(file, Buffer.from(await wb.xlsx.writeBuffer() as ArrayBuffer))

    await page.getByRole('button', { name: 'Nhập từ Excel' }).click()
    const dlg = page.getByRole('dialog', { name: 'Nhập tài khoản từ Excel' })
    // File mẫu tải được
    const [tpl] = await Promise.all([page.waitForEvent('download'), dlg.getByRole('button', { name: 'Tải file mẫu' }).click()])
    expect(tpl.suggestedFilename()).toBe('mau-tai-khoan.xlsx')
    await dlg.locator('input[type=file]').setInputFiles(file)
    await expect(dlg.getByText('✓ Hợp lệ')).toHaveCount(3)
    await expect(dlg.getByText('giangvt…')).toBeVisible()               // xem trước tên tự tạo
    const [result] = await Promise.all([
      page.waitForEvent('download', { timeout: 30_000 }),
      dlg.getByRole('button', { name: 'Tạo 3 tài khoản' }).click(),
    ])
    expect(result.suggestedFilename()).toMatch(/^tai-khoan-da-cap-.*\.xlsx$/)
    // File kết quả có mật khẩu
    const out = new ExcelJS.Workbook(); await out.xlsx.readFile(await result.path())
    const rows = out.worksheets[0]!.getSheetValues().slice(3).filter(Boolean) as unknown[][]
    expect(rows.length).toBe(3)
    expect(rows.every(r => String(r[5] || '').length >= 8)).toBe(true)   // cột Mật khẩu
    fs.rmSync(file, { force: true })

    // Lỡ mất file → "Mật khẩu chưa đổi" vẫn xem lại được
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Mật khẩu chưa đổi' }).click()
    const cred = page.getByRole('dialog', { name: 'Mật khẩu chưa đổi' })
    await expect(cred.getByText('Vũ Thành Giang')).toBeVisible()
    await expect(cred.locator('tr', { hasText: 'Vũ Thành Giang' }).locator('.font-mono').nth(1)).toHaveText(/\S{8,}/)
    expect(errors).toEqual([])
    await ctx.close()
  })

  test('bộ lọc danh sách: tìm không dấu, lọc trạng thái', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'company')
    await page.goto('/manage/accounts')
    await page.getByPlaceholder('Tìm họ tên, tên đăng nhập…').fill('nguyen van an')
    await expect(page.locator('table.data-table tbody tr', { hasText: 'Nguyễn Văn An' })).toBeVisible()
    await page.getByRole('button', { name: /Chưa đổi mật khẩu/ }).first().click()
    await expect(page.getByText('Không có tài khoản nào khớp bộ lọc.')).toBeVisible()   // An đã đổi mật khẩu
    await page.getByRole('button', { name: 'Xóa lọc' }).first().click()
    await expect(page.locator('table.data-table tbody tr').first()).toBeVisible()
    await ctx.close()
  })

  test('cán bộ trung đội chỉ thấy và quản lý học viên trung đội mình', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'td1')
    await page.goto('/manage/accounts')
    await expect(page.getByText('Nguyễn Văn An')).toBeVisible()
    await expect(page.getByText('Lê Quốc Cường')).toHaveCount(0)        // hv3 thuộc TĐ2
    await expect(page.getByRole('button', { name: 'Trung đội', exact: true })).toHaveCount(0)  // không có khối quản lý đơn vị
    await ctx.close()
  })

  test('đặt lại mật khẩu: hộp thoại hiện ngay (đang tạo…), có nút sao chép, bấm đúp để sao chép', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'td1')
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/manage/accounts')
    await page.locator('tr', { hasText: 'Trần Minh Bảo' }).getByTitle('Đặt lại mật khẩu').click()
    await page.locator('.system-dialog-panel').getByRole('button', { name: 'Đặt lại' }).click()
    const dlg = page.getByRole('dialog', { name: 'Đặt lại mật khẩu', exact: true })
    await expect(dlg).toBeVisible()                                         // mở ngay, không chờ máy chủ
    await expect(dlg.getByTestId('cred-username')).toHaveText('e2e.hv2', { timeout: 15_000 })
    const pw = (await dlg.getByTestId('cred-password').innerText()).trim()
    expect(pw.length).toBeGreaterThanOrEqual(8)
    await dlg.getByRole('button', { name: 'Sao chép mật khẩu tạm' }).click()
    await expect(dlg.getByRole('button', { name: 'Sao chép mật khẩu tạm' })).toContainText('Đã chép')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(pw)
    await dlg.getByTestId('cred-username').dblclick()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('e2e.hv2')
    await dlg.getByRole('button', { name: 'Sao chép cả hai' }).click()
    // Windows đổi \n thành \r\n trong bộ nhớ tạm
    expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(`Tên đăng nhập: e2e.hv2\nMật khẩu: ${pw}`)
    await dlg.getByRole('button', { name: 'Đã hiểu' }).click()
    // Khôi phục mật khẩu test để các kịch bản sau đăng nhập được
    await db().auth.admin.updateUserById(S().users.hv2!.id, { password: S().users.hv2!.password })
    await db().from('profiles').update({ must_change_password: false }).eq('id', S().users.hv2!.id)
    expect(errors).toEqual([])
    await ctx.close()
  })

  test('khóa tài khoản → không đăng nhập được; mở khóa → vào lại được', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'td1')
    await page.goto('/manage/accounts')
    const row = page.locator('tr', { hasText: 'Trần Minh Bảo' })
    await row.getByTitle('Khóa').click()
    await expect(page.getByText('Đã khóa.')).toBeVisible()
    const other = await browser.newContext(); const p2 = await other.newPage()
    await p2.goto('/login')
    await p2.getByLabel(/Tên đăng nhập hoặc email/).fill('e2e.hv2')
    await p2.locator('#login-pw').fill(S().users.hv2!.password)
    await p2.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await expect(p2.getByRole('alert')).toContainText(/khóa/i)
    await row.getByTitle('Mở khóa').click()
    await expect(page.getByText('Đã mở khóa.')).toBeVisible()
    await other.close(); await ctx.close()
  })
})

test.describe('Phân trang bảng', () => {
  test('danh sách tài khoản dài: chia trang, chuyển trang, đổi số dòng (nhớ lựa chọn)', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'admin')
    await page.goto('/manage/accounts')
    // Bỏ lọc "Cán bộ đại đội" để xem toàn tiểu đoàn
    await page.getByRole('combobox').filter({ hasText: 'Cán bộ đại đội' }).click()
    await page.getByRole('option', { name: 'Mọi vai trò' }).click()
    const rows = page.locator('table.data-table tbody tr')
    const pager = page.getByRole('navigation', { name: 'Phân trang' })
    const total = Number((await page.getByText(/\d+ tài khoản$/).first().innerText()).match(/(\d+) tài khoản/)?.[1] ?? 0)
    test.skip(total <= 20, 'Cần hơn 20 tài khoản để thử phân trang')
    await expect(pager).toContainText(`1–20 / ${total}`)
    await expect(rows).toHaveCount(20)
    await pager.getByRole('button', { name: 'Trang 2' }).click()
    await expect(pager).toContainText(`21–${Math.min(40, total)}`)
    await expect(pager.getByRole('button', { name: 'Trang 2' })).toHaveAttribute('aria-current', 'page')
    // Đổi số dòng mỗi trang → về trang 1, và được nhớ khi quay lại
    await pager.getByRole('combobox', { name: 'Số dòng mỗi trang' }).click()
    await page.getByRole('option', { name: '10 tài khoản' }).click()
    await expect(rows).toHaveCount(10)
    await expect(pager).toContainText(`1–10 / ${total}`)
    // Tìm kiếm → về trang 1, ít kết quả thì ẩn thanh phân trang
    await page.getByPlaceholder('Tìm họ tên, tên đăng nhập…').fill('e2e.hv1')
    await expect(pager).toHaveCount(0)
    await page.reload()
    await page.getByRole('combobox').filter({ hasText: 'Cán bộ đại đội' }).click()
    await page.getByRole('option', { name: 'Mọi vai trò' }).click()
    await expect(rows).toHaveCount(10)
    expect(errors).toEqual([])
    await ctx.close()
  })
})
