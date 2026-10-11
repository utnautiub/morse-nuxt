import { initDB, startSync } from '~/utils/db'

// Mở kho offline TRƯỚC khi ứng dụng hiển thị (Nuxt chờ plugin async), rồi bật đồng bộ nền.
export default defineNuxtPlugin({
  name: 'morse-db',
  parallel: false,
  async setup() {
    await initDB()
    startSync()
  },
})
