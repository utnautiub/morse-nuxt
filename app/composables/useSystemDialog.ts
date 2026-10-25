import { ref } from 'vue'

export type SystemDialogKind = 'alert' | 'confirm' | 'prompt'
export interface SystemDialogOptions {
  kind: SystemDialogKind
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  placeholder?: string
  defaultValue?: string
  destructive?: boolean
  inputLabel?: string
}
export interface SystemDialogRequest extends SystemDialogOptions { id: string }
type DialogResult = boolean | string | null

const resolvers = new Map<string, (value: DialogResult) => void>()
let nextId = 0
const current = ref<SystemDialogRequest | null>(null)

/** Bộ modal dùng chung toàn ứng dụng. Các thao tác confirm/alert/prompt dùng giao diện thống nhất thay cho hộp thoại trình duyệt. */
export function useSystemDialog() {
  function resolve(id: string, result: DialogResult) {
    const finish = resolvers.get(id)
    resolvers.delete(id)
    if (current.value?.id === id) current.value = null
    finish?.(result)
  }

  function open(options: SystemDialogOptions): Promise<DialogResult> {
    if (current.value) resolve(current.value.id, current.value.kind === 'confirm' ? false : null)
    const id = `system-dialog-${Date.now().toString(36)}-${(++nextId).toString(36)}`
    current.value = { ...options, id }
    return new Promise((done) => { resolvers.set(id, done) })
  }

  function alert(options: Omit<SystemDialogOptions, 'kind'> | string): Promise<void> {
    const opts = typeof options === 'string' ? { title: options } : options
    return open({ ...opts, kind: 'alert' }).then(() => undefined)
  }
  function confirm(options: Omit<SystemDialogOptions, 'kind'> | string): Promise<boolean> {
    const opts = typeof options === 'string' ? { title: options } : options
    return open({ ...opts, kind: 'confirm' }).then(result => result === true)
  }
  function prompt(options: Omit<SystemDialogOptions, 'kind'>): Promise<string | null> {
    return open({ ...options, kind: 'prompt' }).then(result => typeof result === 'string' ? result : null)
  }

  return { current, resolve, alert, confirm, prompt }
}
