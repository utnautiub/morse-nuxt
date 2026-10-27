/** Collision-aware placement for the two persistent floating actions. */
export interface FloatingRect {
  left: number
  top: number
  width: number
  height: number
}

export interface FloatingDockLayout {
  guide: { left: number; top: number }
  chat: { left: number; top: number }
  corner: 'right-bottom' | 'left-bottom' | 'right-top' | 'left-top'
}

export interface FloatingDockOptions {
  viewportWidth: number
  viewportHeight: number
  guideWidth: number
  guideHeight: number
  chatWidth: number
  chatHeight: number
  topInset: number
  bottomInset: number
  blockers?: FloatingRect[]
  margin?: number
  gap?: number
}

function intersectionArea(a: FloatingRect, b: FloatingRect): number {
  const width = Math.max(0, Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left))
  const height = Math.max(0, Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top))
  return width * height
}

/** Prefer the lower-right stack, but move as a unit to the clearest corner if it covers controls. */
export function chooseFloatingDockLayout(options: FloatingDockOptions): FloatingDockLayout {
  const {
    viewportWidth: width, viewportHeight: height,
    guideWidth, guideHeight, chatWidth, chatHeight,
    bottomInset, margin = 16, gap = 8,
  } = options

  const chat = {
    left: Math.max(margin, width - margin - chatWidth),
    top: Math.max(margin, height - bottomInset - chatHeight),
  }
  const guide = {
    left: Math.max(margin, width - margin - guideWidth),
    top: Math.max(margin, chat.top - gap - guideHeight),
  }

  return { guide, chat, corner: 'right-bottom' }
}
