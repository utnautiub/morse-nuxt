import { apiAs, db, expect, loginAs, S, test, U } from '../fixtures'

test.describe('Phân quyền', () => {
  test('học viên / người tự học không vào được trang quản lý', async ({ browser }) => {
    for (const key of ['hv1', 'tudo']) {
      const { ctx, page } = await loginAs(browser, key)
      await page.goto('/manage/accounts')
      await expect(page).toHaveURL(/\/account/)
      await expect(page.getByRole('link', { name: /Quản lý/ })).toHaveCount(0)
      await ctx.close()
    }
  })

  test('cán bộ mở trang luyện tập → về trang quản lý + lời nhắc', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'td1')
    await page.goto('/train/koch')
    await expect(page).toHaveURL(/\/manage\/overview$/)
    await expect(page.getByText('Tài khoản cán bộ chỉ dùng để quản lý')).toBeVisible()
    // Menu cán bộ không có mục học tập
    await expect(page.getByRole('navigation', { name: 'Điều hướng chính' }).getByText('Bảng mã')).toHaveCount(0)
    await page.goto('/leaderboard')
    await expect(page).toHaveURL(/\/manage\/leaderboard/)
    await ctx.close()
  })

  test('API: học viên không gọi được chức năng quản lý', async () => {
    const hv = await apiAs('hv1')
    for (const [path, body] of [
      ['/api/manage/users/create', { full_name: 'Hack', role: 'student' }],
      ['/api/manage/users/update', { id: U('hv2').id, action: 'reset-password' }],
      ['/api/manage/units', { action: 'create', kind: 'company', name: 'Hack' }],
      ['/api/manage/exams', { title: 'x', user_ids: [U('hv2').id] }],
      ['/api/manage/users/credentials', {}],
      ['/api/manage/audit', {}],
    ] as const) {
      const r = await hv.call(path, body)
      expect(r.status, `${path} phải bị chặn`).toBe(403)
    }
  })

  test('API: cán bộ trung đội không đụng được trung đội khác', async () => {
    const td1 = await apiAs('td1')
    const r1 = await td1.call('/api/manage/users/update', { id: U('hv3').id, action: 'reset-password' })   // hv3 thuộc TĐ2
    expect(r1.status).toBe(403)
    const r2 = await td1.call('/api/manage/exams', { title: 'x', mode: 'basic', speed: 15, unit_id: S().platoonIds[1], user_ids: [U('hv3').id] })
    expect([400, 403]).toContain(r2.status)
    // Danh sách mật khẩu tạm chỉ gồm học viên TĐ1
    const r3 = await td1.call<{ username: string }[]>('/api/manage/users/credentials', {})
    expect(r3.status).toBe(200)
    expect(r3.data.every(x => !x.username.includes('hv3'))).toBe(true)
  })

  test('API: đại đội quản lý trung đội + học viên của mình, không vượt phạm vi', async () => {
    const dd = await apiAs('company')
    // Được: tạo học viên / cán bộ trung đội trong đại đội mình, sửa học viên, lập + xóa trung đội của mình
    // (tài khoản tạm: không đặt lại mật khẩu tài khoản test dùng chung, kẻo các kịch bản sau không đăng nhập được)
    const mk = await dd.call<{ id: string }>('/api/manage/users/create', { full_name: 'Phan Văn Tạm', role: 'platoon', unit_id: S().platoonIds[1] })
    expect(mk.status).toBe(200)
    expect((await dd.call('/api/manage/users/update', { id: mk.data.id, action: 'reset-password' })).status).toBe(200)
    expect((await dd.call('/api/manage/users/update', { id: mk.data.id, role: 'student', unit_id: S().platoonIds[0] })).status).toBe(200)
    await db().auth.admin.deleteUser(mk.data.id)
    expect((await dd.call('/api/manage/users/update', { id: U('hv1').id, full_name: U('hv1').full_name })).status).toBe(200)
    const pl = await dd.call<{ id: string }>('/api/manage/units', { action: 'create', kind: 'platoon', name: 'TĐ Kiểm thử tạm' })
    expect(pl.status).toBe(200)
    expect((await dd.call('/api/manage/units', { action: 'delete', id: pl.data.id })).status).toBe(200)
    // Không được: tạo đại đội / cán bộ đại đội / quản trị, sửa quản trị, đổi tên đại đội, đơn vị ngoài phạm vi
    expect((await dd.call('/api/manage/units', { action: 'create', kind: 'company', name: 'ĐĐ Hack' })).status).toBe(403)
    expect((await dd.call('/api/manage/units', { action: 'rename', id: S().companyId, name: 'Đổi' })).status).toBe(403)
    expect((await dd.call('/api/manage/users/create', { full_name: 'X Y', role: 'company', unit_id: S().companyId })).status).toBe(403)
    expect((await dd.call('/api/manage/users/create', { full_name: 'X Y', role: 'admin' })).status).toBe(403)
    expect((await dd.call('/api/manage/users/update', { id: U('admin').id, disabled: true })).status).toBe(403)
    expect((await dd.call('/api/manage/users/update', { id: U('hv1').id, role: 'company', unit_id: S().companyId })).status).toBe(403)
    expect([400, 403]).toContain((await dd.call('/api/manage/users/create', { full_name: 'X Y', role: 'student', unit_id: '00000000-0000-0000-0000-000000000001' })).status)
  })

  test('API: tiểu đoàn không bị giới hạn nhưng giao bài là việc của đại đội / trung đội', async () => {
    const dd = await apiAs('company')
    const ex = await dd.call<{ exam: { id: string }; assigned: number }>('/api/manage/exams', { title: 'E2E đại đội giao', mode: 'basic', speed: 15, unit_id: S().platoonIds[1], user_ids: [U('hv3').id] })
    expect(ex.status).toBe(200)
    expect(ex.data.assigned).toBe(1)
    expect((await dd.call('/api/manage/exams', { action: 'close', id: ex.data.exam.id })).status).toBe(200)
    const au = await dd.call<{ action: string }[]>('/api/manage/audit', {})
    expect(au.status).toBe(200)
    expect(au.data.some(x => x.action === 'exam.create')).toBe(true)
  })

  test('CSDL (RLS): học viên chỉ thấy chính mình, không đọc đáp án / mật khẩu tạm / nhật ký', async () => {
    const hv = await apiAs('hv1')
    const { data: profiles } = await hv.sb.from('profiles').select('username')
    expect(profiles?.map(p => p.username)).toEqual([U('hv1').username])
    const { data: recs } = await hv.sb.from('user_records').select('user_id').neq('user_id', U('hv1').id)
    expect(recs ?? []).toHaveLength(0)
    for (const t of ['exam_keys', 'temp_passwords', 'audit_log']) {
      const { data, error } = await hv.sb.from(t).select('*').limit(1)
      expect(error || (data ?? []).length === 0, `không được đọc ${t}`).toBeTruthy()
    }
    // Không tự nâng quyền / đổi đơn vị
    await hv.sb.from('profiles').update({ role: 'admin' }).eq('id', U('hv1').id)
    const { data: me } = await hv.sb.from('profiles').select('role').eq('id', U('hv1').id).single()
    expect(me?.role).toBe('student')
  })

  test('CSDL (RLS): người tự học không bị ai thấy, kể cả quản trị', async () => {
    const ad = await apiAs('admin')
    const { data } = await ad.sb.from('profiles').select('id').eq('id', U('tudo').id)
    expect(data ?? []).toHaveLength(0)
  })
})
