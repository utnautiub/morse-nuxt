/** Tài khoản vừa cấp / đặt lại mật khẩu. */
export interface IssuedCredential { username: string; password: string }

/** Trạng thái hộp thoại "mật khẩu đã cấp" (một hộp dùng chung toàn ứng dụng, đặt ở layout). */
export const credentialNotice = reactive({
  open: false, loading: false, title: '', who: '', hint: '', error: '',
  username: '', password: '',
})

/**
 * Hiện tài khoản + mật khẩu vừa cấp, có nút sao chép.
 * - `show(opts, task)`: mở NGAY với trạng thái "đang tạo…", chạy `task` (gọi máy chủ) rồi hiện kết quả trong cùng hộp.
 * - `show(opts, cred)`: đã có kết quả (VD sau khi lưu biểu mẫu) → hiện luôn.
 */
export function useCredentialNotice() {
  async function show(
    opts: { title: string; who?: string; hint?: string },
    task: IssuedCredential | (() => Promise<IssuedCredential>),
  ): Promise<IssuedCredential | null> {
    Object.assign(credentialNotice, { open: true, error: '', username: '', password: '', who: '', hint: '', ...opts })
    if (typeof task !== 'function') {
      Object.assign(credentialNotice, { loading: false, username: task.username, password: task.password })
      return task
    }
    credentialNotice.loading = true
    try {
      const r = await task()
      Object.assign(credentialNotice, { username: r.username, password: r.password })
      return r
    } catch (e) {
      credentialNotice.error = (e as Error).message || 'Không thực hiện được.'
      return null
    } finally { credentialNotice.loading = false }
  }
  return { show }
}
