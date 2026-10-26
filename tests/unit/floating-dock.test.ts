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

test('floating dock prefers lower-right when it is clear', () => {
  const layout = chooseFloatingDockLayout(base)
  assert.equal(layout.corner, 'right-bottom')
})

test('floating dock moves to another corner when a control occupies lower-right', () => {
  const layout = chooseFloatingDockLayout({
    ...base,
    blockers: [{ left: 275, top: 615, width: 125, height: 105 }],
  })
  assert.notEqual(layout.corner, 'right-bottom')
})
