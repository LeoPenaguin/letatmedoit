import { expect, test } from 'vitest'
import { nextZoom } from './zoom.ts'

test('reaches 200 % and comes back', () => {
  expect(nextZoom(1.75, 'in')).toBe(2)
  expect(nextZoom(2, 'out')).toBe(1.75)
})

test('stays at the last level at either end', () => {
  expect(nextZoom(3, 'in')).toBe(3)
  expect(nextZoom(1, 'out')).toBe(1)
})
