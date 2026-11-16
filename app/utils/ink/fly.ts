// Hiệu ứng nét chữ bay từ ô viết xuống ô của bảng điện. Chỉ chạy trên trình duyệt; không đụng vào dữ liệu.

export interface FlyBox { left: number; top: number; width: number; height: number }

/** Có nên bỏ hiệu ứng (người dùng chọn giảm chuyển động)? */
export const reducedMotion = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Phép biến đổi đưa một hộp `from` trùng với hộp `to` (tịnh tiến + co theo cạnh nhỏ hơn). Hàm thuần. */
export function flyTransform(from: FlyBox, to: FlyBox): { dx: number; dy: number; scale: number } {
  const cx = (b: FlyBox) => b.left + b.width / 2, cy = (b: FlyBox) => b.top + b.height / 2
  const scale = Math.min(to.width / Math.max(1, from.width), to.height / Math.max(1, from.height))
  return { dx: cx(to) - cx(from), dy: cy(to) - cy(from), scale }
}

/**
 * Tạo bản sao nét chữ (SVG) ngay tại ô viết, rồi cho bay tới `target`. Trả về Promise xong khi đáp xuống.
 * Dùng Web Animations API; không hỗ trợ hoặc giảm chuyển động thì kết thúc ngay.
 */
export function flyInk(svg: string, from: DOMRect, target: Element, ms = 520): Promise<void> {
  if (typeof document === 'undefined' || reducedMotion()) return Promise.resolve()
  const el = document.createElement('div')
  el.setAttribute('aria-hidden', 'true')
  el.className = 'ink-fly'
  Object.assign(el.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, zIndex: '90', pointerEvents: 'none', transformOrigin: 'center center', color: 'inherit' })
  el.innerHTML = svg
  const inner = el.firstElementChild as SVGElement | null
  if (inner) { inner.setAttribute('width', '100%'); inner.setAttribute('height', '100%') }
  document.body.appendChild(el)
  const to = target.getBoundingClientRect()
  const { dx, dy, scale } = flyTransform(from, to)
  if (typeof el.animate !== 'function') { el.remove(); return Promise.resolve() }
  const anim = el.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0 },
    { transform: `translate(${dx * 0.12}px,${dy * 0.12 - 18}px) scale(${1 + (scale - 1) * 0.12})`, opacity: 1, offset: 0.16 },
    { transform: `translate(${dx}px,${dy}px) scale(${scale})`, opacity: 0.95, offset: 1 },
  ], { duration: ms, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' })
  return new Promise((resolve) => {
    const done = () => { el.remove(); resolve() }
    anim.onfinish = done; anim.oncancel = done
  })
}
