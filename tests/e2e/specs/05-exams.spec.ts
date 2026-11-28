import type { Page } from '@playwright/test'
import { apiAs, db, expect, loginAs, test, timed, U } from '../fixtures'

/** Trả lời `n` câu trên trang thi (chờ tới lượt nhập rồi gõ phím). */
async function answer(page: Page, n: number, key = 'E') {
  for (let i = 0; i < n; i++) {
    await expect(page.getByText('Đang chờ nhập').first()).toBeVisible({ timeout: 20_000 })
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.keyboard.press(key)
    await expect(page.getByText('Đang chờ nhập').first()).toBeHidden({ timeout: 5000 }).catch(() => {})
  }
}

test.describe('Kiểm tra (giao bài → làm → đóng bài/thu bài → chấm)', () => {
  test('giao bài: học viên nhận ngay; đóng giữa chừng → thu bài, chấm, máy học viên dừng', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    const hv = await loginAs(browser, 'hv1')
    await hv.page.goto('/account')

    // Cán bộ chọn học viên và giao bài
    await td.page.goto('/manage')
    await td.page.locator('tr', { hasText: 'Nguyễn Văn An' }).getByRole('checkbox').click()
    await td.page.locator('tr', { hasText: 'Trần Minh Bảo' }).getByRole('checkbox').click()
    await td.page.getByRole('button', { name: /Giao kiểm tra \(2\)/ }).click()
    const dlg = td.page.getByRole('dialog')
    await dlg.getByPlaceholder(/Kiểm tra cơ bản/).fill('E2E bài thu khi đóng')
    await dlg.getByRole('button', { name: /Giao cho 2 người/ }).click()
    await td.page.waitForURL(/\/manage\/exams\//)
    const examUrl = td.page.url()

    // Học viên nhận thông báo (realtime hoặc hỏi lại ≤ 30 s)
    await timed('học viên nhận bài được giao', 32_000, async () => {
      await expect(hv.page.getByRole('dialog', { name: 'Bạn được giao bài kiểm tra' })).toBeVisible({ timeout: 35_000 })
    })
    await hv.page.getByRole('button', { name: 'Làm bài ngay' }).click()
    await hv.page.getByRole('button', { name: /Bắt đầu làm bài kiểm tra/ }).click()
    await answer(hv.page, 3)

    // Cán bộ thấy tiến độ "Đang làm · x/60 câu"
    await td.page.goto(examUrl)
    await expect(td.page.locator('tr', { hasText: 'Nguyễn Văn An' })).toContainText(/Đang làm · [1-9]\d*\/60 câu/, { timeout: 15_000 })

    // Đóng bài
    await td.page.getByRole('button', { name: 'Đóng bài' }).click()
    await td.page.getByRole('button', { name: 'Đóng bài & chấm' }).click()
    await expect(td.page.getByText(/Đã thu và chấm 1 bài đang làm/)).toBeVisible()
    await expect(td.page.locator('tr', { hasText: 'Nguyễn Văn An' })).toContainText('THU BÀI')
    await expect(td.page.locator('tr', { hasText: 'Trần Minh Bảo' })).toContainText('Không làm')

    // Máy học viên tự dừng và hiện điểm thu bài
    await timed('máy học viên dừng bài sau khi đóng', 20_000, async () => {
      await expect(hv.page.getByText('Cán bộ đã đóng bài — hệ thống đã thu bài và chấm.')).toBeVisible({ timeout: 25_000 })
    })
    await expect(hv.page.getByText(/Đang chờ nhập/)).toHaveCount(0)

    // Không nộp thêm được: nộp đủ 60 câu sau khi đóng vẫn giữ điểm thu bài
    const api = await apiAs('hv1')
    const { data: a } = await db().from('exam_assignments').select('id, score, auto_submitted').eq('user_id', U('hv1').id).eq('auto_submitted', true).order('submitted_at', { ascending: false }).limit(1).single()
    expect(a?.auto_submitted).toBe(true)
    const again = await api.call<{ score: number; already: boolean }>('/api/exams/submit', { assignment_id: a!.id, letters: Array(30).fill('A'), digits: Array(30).fill('1'), response_ms: [], blur_count: 0, duration_s: 5 })
    expect(again.data.already).toBe(true)
    expect(Number(again.data.score)).toBe(Number(a!.score))
    expect((await api.call('/api/exams/start', { assignment_id: a!.id })).status).toBe(409)

    expect(td.errors).toEqual([])
    expect(hv.errors).toEqual([])
    await td.ctx.close(); await hv.ctx.close()
  })

  test('chấm điểm đúng: nộp đủ, máy chủ chấm lại (không tin điểm máy học viên)', async () => {
    const td = await apiAs('td1')
    const made = await td.call<{ exam: { id: string } }>('/api/manage/exams', { title: 'E2E chấm điểm', mode: 'basic', speed: 15, user_ids: [U('hv2').id] })
    expect(made.status).toBe(200)
    const { data: asg } = await db().from('exam_assignments').select('id').eq('exam_id', made.data.exam.id).single()
    const hv = await apiAs('hv2')
    const st = await hv.call<{ letters: string[]; digits: string[] }>('/api/exams/start', { assignment_id: asg!.id })
    expect(st.status).toBe(200)
    // Đúng 45/60 (sai 15 chữ số) → 7.5 điểm, Khá
    const digits = st.data.digits.map((d, i) => i < 15 ? d : (d === '0' ? '1' : '0'))
    const sub = await hv.call<{ score: number; grade: string }>('/api/exams/submit', { assignment_id: asg!.id, letters: st.data.letters, digits, response_ms: [], blur_count: 2, duration_s: 300 })
    expect(sub.status).toBe(200)
    expect(Number(sub.data.score)).toBeCloseTo(7.5, 1)
    expect(sub.data.grade).toBe('kha')
    // Học viên không đọc được đáp án
    const { data: keys } = await hv.sb.from('exam_keys').select('*').eq('exam_id', made.data.exam.id)
    expect(keys ?? []).toHaveLength(0)
  })

  test('kết quả bài: xuất Excel bảng điểm', async ({ browser }) => {
    const td = await loginAs(browser, 'td1')
    await td.page.goto('/manage/exams')
    await td.page.getByRole('link', { name: 'E2E chấm điểm' }).click()
    await expect(td.page.locator('tr', { hasText: 'Trần Minh Bảo' })).toContainText('7.5')
    const [dl] = await Promise.all([td.page.waitForEvent('download'), td.page.getByRole('button', { name: 'Xuất Excel' }).click()])
    expect(dl.suggestedFilename()).toMatch(/^bang-diem-.*\.xlsx$/)
    await td.ctx.close()
  })

  test('xem lại chi tiết bài: học viên xem bài mình (đáp án ẩn tới khi đóng bài), cán bộ xem đủ', async ({ browser }) => {
    const { data: ex } = await db().from('exams').select('id').eq('title', 'E2E chấm điểm').order('created_at', { ascending: false }).limit(1).single()
    const { data: asg } = await db().from('exam_assignments').select('id, responses').eq('exam_id', ex!.id).eq('user_id', U('hv2').id).single()
    // Bài làm lưu trong CSDL KHÔNG chứa đáp án (học viên đọc được dòng của mình)
    expect(JSON.stringify(asg!.responses)).not.toContain('target')
    const hvApi = await apiAs('hv2')
    const { data: own } = await hvApi.sb.from('exam_assignments').select('*').eq('id', asg!.id).single()
    expect(JSON.stringify(own)).not.toContain('target')

    // API: học viên khi bài còn mở → không có đối chiếu; người khác → 404; cán bộ → đủ 60 câu
    const mine = await hvApi.call<{ answers: unknown; key_hidden: boolean; result: { score: number } }>('/api/exams/result', { assignment_id: asg!.id })
    expect(mine.status).toBe(200)
    expect(mine.data.answers).toBeNull()
    expect(mine.data.key_hidden).toBe(true)
    expect((await (await apiAs('hv1')).call('/api/exams/result', { assignment_id: asg!.id })).status).toBe(404)
    expect((await (await apiAs('td2')).call('/api/exams/result', { assignment_id: asg!.id })).status).toBe(404)
    const full = await (await apiAs('td1')).call<{ answers: { letters: { ok: boolean }[]; digits: { ok: boolean }[] } }>('/api/exams/result', { assignment_id: asg!.id })
    expect(full.data.answers!.letters).toHaveLength(30)
    expect(full.data.answers!.digits.filter(x => !x.ok)).toHaveLength(15)

    // Giao diện học viên: bấm bài trong "Kết quả kiểm tra"
    const hv = await loginAs(browser, 'hv2')
    await hv.page.goto('/account')
    await hv.page.getByRole('button', { name: 'Xem chi tiết E2E chấm điểm' }).click()
    const dlg = hv.page.getByRole('dialog', { name: 'E2E chấm điểm' })
    await expect(dlg).toContainText('7.5')
    await expect(dlg).toContainText('Khá')
    await expect(dlg).toContainText('sau khi cán bộ đóng bài')
    await expect(dlg.getByText('Chữ số', { exact: true })).toHaveCount(0)

    // Giao diện cán bộ: nút "Xem bài làm" trong bảng kết quả
    const td = await loginAs(browser, 'td1')
    await td.page.goto(`/manage/exams/${ex!.id}`)
    await td.page.getByRole('button', { name: 'Xem bài làm của Trần Minh Bảo' }).click()
    const tdDlg = td.page.getByRole('dialog', { name: 'E2E chấm điểm' })
    await expect(tdDlg.getByText('Chữ số', { exact: true })).toBeVisible()
    await expect(tdDlg).toContainText('sai / bỏ trống 15/30')
    await tdDlg.getByRole('button', { name: 'Đóng' }).first().click()

    // Đóng bài → học viên thấy bảng đối chiếu
    await td.page.getByRole('button', { name: 'Đóng bài', exact: true }).click()
    await td.page.getByRole('button', { name: 'Đóng bài & chấm' }).click()
    await expect(td.page.getByRole('button', { name: 'Mở lại' })).toBeVisible()
    await hv.page.reload()
    await hv.page.getByRole('button', { name: 'Xem chi tiết E2E chấm điểm' }).click()
    await expect(hv.page.getByRole('dialog', { name: 'E2E chấm điểm' }).getByText('Chữ số', { exact: true })).toBeVisible()
    // Hồ sơ học viên (cán bộ) cũng mở được chi tiết
    await td.page.goto(`/manage/student/${U('hv2').id}`)
    await td.page.getByRole('button', { name: 'Xem chi tiết E2E chấm điểm' }).click()
    await expect(td.page.getByRole('dialog', { name: 'E2E chấm điểm' })).toContainText('7.5')
    // Trang Tiến bộ của học viên cũng có danh sách bài kiểm tra, mở được chi tiết
    await hv.page.goto('/progress')
    const card = hv.page.getByTestId('progress-exams')
    await expect(card.getByText('Bài kiểm tra được giao')).toBeVisible()
    await card.getByRole('row', { name: 'Xem chi tiết E2E chấm điểm' }).click()
    await expect(hv.page.getByRole('dialog', { name: 'E2E chấm điểm' }).getByText('Chữ số', { exact: true })).toBeVisible()
    expect(hv.errors).toEqual([]); expect(td.errors).toEqual([])
    await hv.ctx.close(); await td.ctx.close()
  })
})
