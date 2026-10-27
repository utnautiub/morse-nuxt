import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseFloatingDockLayout } from '../../app/utils/floating-dock'

const base = {
  viewportWidth: 400,
  viewportHeight: 800,
  guideWidth: 105,
  guideHeight: 36,
  chatWidth: 48,
  chatHeight: 48,
  topInset: 80,
  bottomInset: 88,
  margin: 12,
  gap: 8,
}

test('floating assist dock stays fixed as one lower-right cluster', () => {
  const layout = chooseFloatingDockLayout(base)
  assert.equal(layout.corner, 'right-bottom')
  assert.equal(layout.chat.left, 340)
  assert.equal(layout.chat.top, 664)
  assert.equal(layout.guide.left, 283)
  assert.equal(layout.guide.top, 620)
})

test('floating assist dock ignores blockers and does not jump to another corner', () => {
  const layout = chooseFloatingDockLayout({
    ...base,
    blockers: [{ left: 275, top: 615, width: 125, height: 105 }],
  })
  assert.equal(layout.corner, 'right-bottom')
})
