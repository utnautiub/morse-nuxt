// Thanh điều hướng: tự sắp xếp (kéo thả / nút), mục luôn có chữ, thiếu chỗ thì vào menu "Thêm", nút tài khoản trên điện thoại.
import { expect, headerOverlaps, loginAs, test } from '../fixtures'

const mainNav = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Điều hướng chính' })

test.describe('Thanh điều hướng', () => {
  test('người học sắp xếp lại: đưa Xếp hạng lên đầu (nút), kéo thả Tiến bộ; thanh dưới điện thoại đổi theo', async ({ browser }) => {
    const { ctx, page, errors } = await loginAs(browser, 'hv1', { viewport: { width: 1440, height: 860 } })
    await page.goto('/learn')
    await page.getByRole('button', { name: 'Đổi màu giao diện' }).click()
    await page.getByRole('button', { name: 'Sắp xếp thanh điều hướng' }).click()
    const dlg = page.getByRole('dialog', { name: 'Sắp xếp thanh điều hướng' })
    // Nút lên: Xếp hạng (vị trí 6) lên đầu
    // Bắt đầu từ thứ tự mặc định (thứ tự lưu theo tài khoản có thể còn từ lần chạy trước)
    if (await dlg.getByRole('button', { name: 'Mặc định' }).isEnabled()) await dlg.getByRole('button', { name: 'Mặc định' }).click()
    await expect(dlg.locator('li').first()).toContainText('Bảng mã')
    for (let i = 0; i < 5; i++) await dlg.getByRole('button', { name: 'Đưa Xếp hạng lên' }).click()
    // Kéo thả: Tiến bộ lên vị trí 2 (dưới Xếp hạng)
    const grip = dlg.getByRole('button', { name: 'Kéo để đổi vị trí Tiến bộ' })
    const target = dlg.locator('li').nth(1)
    const g = (await grip.boundingBox())!, t = (await target.boundingBox())!
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2)
    await page.mouse.down()
    await page.mouse.move(g.x + g.width / 2, t.y + 4, { steps: 12 })
    await page.mouse.up()
    await expect(dlg.locator('li').nth(0)).toContainText('Xếp hạng')
    await expect(dlg.locator('li').nth(1)).toContainText('Tiến bộ')
    await dlg.getByRole('button', { name: 'Lưu thứ tự' }).click()

    const links = mainNav(page).locator(':scope > a, :scope > div > button')
    await expect(links.nth(0)).toHaveText(/Xếp hạng/)
    await expect(links.nth(1)).toHaveText(/Tiến bộ/)
    // Giữ nguyên khi tải lại
    await page.reload()
    await expect(mainNav(page).locator(':scope > a').first()).toHaveText(/Xếp hạng/)

    // Điện thoại: thanh dưới lấy 5 mục đầu theo thứ tự mới
    await page.setViewportSize({ width: 390, height: 844 })
    const bottom = page.getByRole('navigation', { name: 'Điều hướng nhanh' })
    await expect(bottom.locator('a').first()).toContainText('Xếp hạng')
    await expect(bottom.locator('a').nth(1)).toContainText('Tiến bộ')

    // Khôi phục mặc định
    await page.setViewportSize({ width: 1440, height: 860 })
    await page.getByRole('button', { name: 'Đổi màu giao diện' }).click()
    await page.getByRole('button', { name: 'Sắp xếp thanh điều hướng' }).click()
    await page.getByRole('dialog', { name: 'Sắp xếp thanh điều hướng' }).getByRole('button', { name: 'Mặc định' }).click()
    await page.getByRole('dialog', { name: 'Sắp xếp thanh điều hướng' }).getByRole('button', { name: 'Lưu thứ tự' }).click()
    await expect(mainNav(page).locator(':scope > a').first()).toHaveText(/Bảng mã/)
    expect(errors).toEqual([])
    await ctx.close()
  })

  test('thiếu chỗ: mục luôn có chữ, phần dư vào menu "Thêm" (mở ra chọn được)', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'hv1', { viewport: { width: 1024, height: 800 } })
    await page.addInitScript(() => localStorage.setItem('morse:font-scale', '1.2'))
    await page.goto('/learn')
    await page.waitForTimeout(500)
    expect(await headerOverlaps(page)).toEqual([])
    // Không có mục nào chỉ còn biểu tượng: mọi mục hiện đều có chữ nhìn thấy được
    const texts = await mainNav(page).locator(':scope > a, :scope > div > button').allInnerTexts()
    expect(texts.every(t => t.trim().length > 1)).toBe(true)
    const more = mainNav(page).getByRole('button', { name: /^Thêm \d+ mục/ })
    await expect(more).toBeVisible()
    await more.click()
    const menu = page.getByRole('menu', { name: 'Mục khác' })
    await expect(menu.getByRole('menuitem', { name: /Huấn luyện viên AI/ })).toBeVisible()
    await menu.getByRole('menuitem', { name: /Huấn luyện viên AI/ }).click()
    await expect(page).toHaveURL(/\/coach/)
    await ctx.close()
  })

  test('mọi bề rộng đều có điều hướng (không còn khoảng 768–1023 trống); sắp xếp có hiệu lực ở 846px', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'hv1', { viewport: { width: 846, height: 900 } })
    for (const w of [700, 767, 768, 846, 1023, 1024]) {
      await page.setViewportSize({ width: w, height: 900 })
      await page.goto('/')
      await page.waitForTimeout(400)
      const top = await mainNav(page).isVisible(), bottom = await page.getByRole('navigation', { name: 'Điều hướng nhanh' }).isVisible()
      expect(top || bottom, `bề rộng ${w}px phải có thanh điều hướng`).toBe(true)
      expect(top && bottom, `bề rộng ${w}px không hiện cả hai thanh`).toBe(false)
    }
    // 846px: sắp xếp → thanh ngang đổi theo, mục dư vào "Thêm"
    await page.setViewportSize({ width: 846, height: 900 })
    await page.goto('/learn')
    await page.getByRole('button', { name: 'Đổi màu giao diện' }).click()
    await page.getByRole('button', { name: 'Sắp xếp thanh điều hướng' }).click()
    const dlg = page.getByRole('dialog', { name: 'Sắp xếp thanh điều hướng' })
    // Bắt đầu từ thứ tự mặc định (thứ tự lưu theo tài khoản có thể còn từ lần chạy trước)
    if (await dlg.getByRole('button', { name: 'Mặc định' }).isEnabled()) await dlg.getByRole('button', { name: 'Mặc định' }).click()
    await expect(dlg.locator('li').first()).toContainText('Bảng mã')
    for (let i = 0; i < 5; i++) await dlg.getByRole('button', { name: 'Đưa Xếp hạng lên' }).click()
    await dlg.getByRole('button', { name: 'Lưu thứ tự' }).click()
    await expect(mainNav(page).locator(':scope > a').first()).toHaveText(/Xếp hạng/)
    expect(await headerOverlaps(page)).toEqual([])
    await page.getByRole('button', { name: 'Đổi màu giao diện' }).click()
    await page.getByRole('button', { name: 'Sắp xếp thanh điều hướng' }).click()
    await dlg.getByRole('button', { name: 'Mặc định' }).click()
    await dlg.getByRole('button', { name: 'Lưu thứ tự' }).click()
    await ctx.close()
  })

  test('điện thoại: nút tài khoản là ô vuông, ảnh đại diện nằm giữa', async ({ browser }) => {
    const { ctx, page } = await loginAs(browser, 'hv1', { viewport: { width: 390, height: 844 } })
    await page.goto('/learn')
    const btn = page.locator('a.account-chip')
    const b = (await btn.boundingBox())!, a = (await btn.locator('svg').first().boundingBox())!
    expect(Math.abs(b.width - b.height)).toBeLessThanOrEqual(2)
    expect(Math.abs((a.x + a.width / 2) - (b.x + b.width / 2))).toBeLessThanOrEqual(1.5)
    await ctx.close()
  })
})
