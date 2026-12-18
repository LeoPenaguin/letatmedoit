import { expect, test } from 'vitest'
import { layoutLines, type PlacedText } from './textLayout.ts'

const piece = (text: string, x: number, y: number, width = text.length * 5): PlacedText => ({
  text,
  x,
  y,
  width,
  height: 10,
})

test('puts back on its line a value drawn long after its label', () => {
  const pieces = [piece('Montant :', 0, 0), piece('Date :', 0, 20), piece('50 €', 70, 21), piece('12/03/2026', 70, 1)]
  expect(layoutLines(pieces)).toBe('Montant :  12/03/2026\nDate :  50 €')
})

test('spaces words, joins letters, and marks a column gap with two spaces', () => {
  expect(layoutLines([piece('Re', 0, 0, 10), piece('çu', 10, 0, 10), piece('fiscal', 22, 0, 30)])).toBe('Reçu fiscal')
  expect(layoutLines([piece('Nom ', 0, 0, 20), piece('X', 22, 0, 5)])).toBe('Nom X')
})

test('leaves out empty pieces', () => {
  expect(layoutLines([piece(' ', 0, 0), piece('Don', 0, 20), { ...piece('?', 0, 40), height: 0 }])).toBe('Don')
})
