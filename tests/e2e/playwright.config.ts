// Kiểm thử đầu-cuối (E2E): chạy trên bản build (.output) + Supabase thật, dữ liệu test riêng (tự tạo, tự xóa).
//   npm run test:e2e          (cần build trước: npx nuxt build)
//   npm run test:e2e -- --grep "Kiểm tra"
import { defineConfig } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT || 3457)

export default defineConfig({
  testDir: './specs',
  outputDir: './.results',
  globalSetup: './setup/global-setup.ts',
  globalTeardown: './setup/global-teardown.ts',
  // Các kịch bản dùng chung một bộ dữ liệu trên Supabase thật ⇒ chạy tuần tự cho chắc chắn.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: './.report', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',            // dùng Chrome đã cài sẵn, không cần tải trình duyệt
    headless: true,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    viewport: { width: 1366, height: 860 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node --env-file=.env .output/server/index.mjs',
    cwd: '../..',
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
