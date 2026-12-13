import { expect, test } from 'vitest'
import { secretCodeError } from './secretCode.ts'

test('accepts a code of 12 characters typed twice the same', () => {
  expect(secretCodeError('douze carac.', 'douze carac.')).toBe('')
})

test('refuses a short code, then two different ones', () => {
  expect(secretCodeError('trop court', 'trop court')).toBe('Ton code secret doit faire 12 caractères au moins.')
  expect(secretCodeError('une petite phrase', 'une autre phrase')).toBe('Les deux codes ne sont pas identiques.')
})
