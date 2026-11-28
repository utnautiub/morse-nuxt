// Khôi phục phiên đăng nhập sau khi kho offline đã sẵn sàng. Không chặn giao diện chờ mạng.
export default defineNuxtPlugin({
  name: 'morse-auth',
  dependsOn: ['morse-db'],
  setup() {
    void initAuth()
  },
})
