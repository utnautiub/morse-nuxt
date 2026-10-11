/** true khi màn hình hẹp (điện thoại). */
export function useMobile(breakpoint = 640) {
  const mobile = ref(false)
  let mq: MediaQueryList | null = null
  const update = () => { mobile.value = !!mq?.matches }
  onMounted(() => {
    mq = window.matchMedia(`(max-width:${breakpoint}px)`)
    update(); mq.addEventListener('change', update)
  })
  onBeforeUnmount(() => mq?.removeEventListener('change', update))
  return mobile
}
