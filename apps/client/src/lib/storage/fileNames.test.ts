import { expect, test } from 'vitest'
import { keptName } from './fileNames.ts'

const nameOf = (originalName: string | undefined, originalExtension = 'pdf') => {
  const fields = { organization: 'Croix-Rouge', date: '2025-03-12' }
  const { stem, extension } = keptName({
    id: 'a',
    fields,
    originalExtension,
    ...(originalName ? { originalName } : {}),
  })
  return `${stem}.${extension}`
}

test.each([
  ['Reçu été 2025.PDF', 'pdf', 'Reçu été 2025.PDF'],
  ['IMG_0042.JPEG', 'jpg', 'IMG_0042.JPEG'],
  ['a/b:c?.pdf', 'pdf', 'a-b-c-.pdf'],
  ['../../secret.pdf', 'pdf', '-..-secret.pdf'],
  ['.hidden.pdf', 'pdf', 'hidden.pdf'],
  ['con.pdf', 'pdf', '_con.pdf'],
  ['reçu', 'pdf', 'reçu.pdf'],
  ['photo.png', 'pdf', 'photo.png.pdf'],
  [undefined, 'pdf', '2025-03-12 Croix-Rouge.pdf'],
])('keeps %s (%s) as %s', (original, extension, expected) => {
  expect(nameOf(original, extension)).toBe(expected)
})

test('shortens an endless name', () => {
  expect(nameOf(`${'a'.repeat(400)}.pdf`)).toHaveLength(124)
})
