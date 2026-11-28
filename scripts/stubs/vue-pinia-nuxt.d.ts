// Khai báo kiểu TỐI THIỂU cho Vue / Pinia / Nuxt, chỉ để `scripts/typecheck-ts.mjs` kiểm tra kiểu các tệp .ts
// (composables, stores, config, plugins) khi chưa cài Nuxt. KHÔNG dùng cho build; `nuxt typecheck` mới là kiểm tra chính thức.
declare module 'vue' {
  export interface Ref<T = any> { value: T }
  export interface ComputedRef<T = any> extends Ref<T> { readonly value: T }
  export type UnwrapRef<T> = T extends Ref<infer V> ? UnwrapRef<V> : T extends (...a: any[]) => any ? T : T extends Date ? T : T extends object ? { [K in keyof T]: UnwrapRef<T[K]> } : T
  export function ref<T>(v: T): Ref<UnwrapRef<T>>
  export function ref<T = any>(): Ref<T | undefined>
  export function shallowRef<T>(v: T): Ref<T>
  export function shallowRef<T = undefined>(): Ref<T | undefined>
  export function computed<T>(fn: () => T): ComputedRef<T>
  export function computed<T>(o: { get: () => T; set: (v: T) => void }): Ref<T>
  export function reactive<T extends object>(o: T): UnwrapRef<T>
  export function watch(src: any, cb: (...a: any[]) => any, opts?: any): () => void
  export function onMounted(fn: () => any): void
  export function onBeforeUnmount(fn: () => any): void
  export function onScopeDispose(fn: () => any): void
  export function nextTick(fn?: () => any): Promise<void>
  export function toRaw<T>(v: T): T
  export function useId(): string
  export type Component = any
  export type HTMLAttributes = { class?: any }
}
declare module 'pinia' {
  type Unwrap<T> = { [K in keyof T]: T[K] extends import('vue').Ref<infer V> ? V : T[K] }
  export function defineStore<T>(id: string, setup: () => T): () => Unwrap<T>
}
declare module '@lucide/vue' { export const Activity: any, BrainCircuit: any, AudioLines: any, BookOpen: any, ChartLine: any, CircleHelp: any, ClipboardCheck: any, FileAudio: any, Gauge: any, House: any, Keyboard: any, MessageCircle: any, PencilLine: any, Settings: any, Sparkles: any, Timer: any, Trophy: any, UserRound: any }
declare module 'clsx' { export type ClassValue = any; export function clsx(...a: any[]): string }
declare module 'tailwind-merge' { export function twMerge(...a: string[]): string }

interface ImportMeta { readonly client: boolean }
