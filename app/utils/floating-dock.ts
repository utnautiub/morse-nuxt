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
    topInset, bottomInset, blockers = [], margin = 16, gap = 8,
  } = options

  const candidates: FloatingDockLayout[] = [
    {
      corner: 'right-bottom',
      chat: { left: width - margin - chatWidth, top: height - bottomInset - chatHeight },
      guide: { left: width - margin - guideWidth, top: height - bottomInset - chatHeight - gap - guideHeight },
    },
    {
      corner: 'left-bottom',
      chat: { left: margin, top: height - bottomInset - chatHeight },
      guide: { left: margin, top: height - bottomInset - chatHeight - gap - guideHeight },
    },
    {
      corner: 'right-top',
      guide: { left: width - margin - guideWidth, top: topInset },
      chat: { left: width - margin - chatWidth, top: topInset + guideHeight + gap },
    },
    {
      corner: 'left-top',
      guide: { left: margin, top: topInset },
      chat: { left: margin, top: topInset + guideHeight + gap },
    },
  ]

  const preferencePenalty: Record<FloatingDockLayout['corner'], number> = {
    'right-bottom': 0,
    'left-bottom': 0.025,
    'right-top': 0.05,
    'left-top': 0.075,
  }
  const score = (candidate: FloatingDockLayout) => {
    const buttons: FloatingRect[] = [
      { ...candidate.chat, width: chatWidth, height: chatHeight },
      ...(guideWidth > 0 && guideHeight > 0 ? [{ ...candidate.guide, width: guideWidth, height: guideHeight }] : []),
    ]
    let total = preferencePenalty[candidate.corner]
    for (const button of buttons) {
      const area = Math.max(1, button.width * button.height)
      for (const blocker of blockers) {
        const overlap = intersectionArea(button, blocker)
        if (overlap <= 0) continue
        // A control partially covered is already inconvenient; weight by the covered share.
        total += (overlap / area) * 2
      }
    }
    return total
  }

  return candidates.reduce((best, candidate) => score(candidate) < score(best) ? candidate : best)
}
