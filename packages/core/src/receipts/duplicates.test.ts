import { expect, test } from 'vitest'
import { findDuplicate } from './duplicates.ts'
import type { Receipt } from './receipt.ts'

const kept: Receipt = {
  id: 'a',
  organization: 'Croix-Rouge',
  kind: 'generalInterest',
  kindToConfirm: false,
  european: false,
  amountCents: 5000,
  date: '2026-03-12',
}
const newOne = (changes: Partial<Receipt>): Receipt => ({ ...kept, id: 'b', ...changes })

test('spots the same organization, amount and date, whatever the case and spaces', () => {
  expect(findDuplicate(newOne({ organization: ' croix-rouge ' }), [kept])).toBe(kept)
})

test('does not compare a receipt with itself', () => {
  expect(findDuplicate(kept, [kept])).toBeUndefined()
})

test('tells apart donations of another amount, date or organization', () => {
  expect(findDuplicate(newOne({ amountCents: 6000 }), [kept])).toBeUndefined()
  expect(findDuplicate(newOne({ date: '2026-04-12' }), [kept])).toBeUndefined()
  expect(findDuplicate(newOne({ organization: 'WWF' }), [kept])).toBeUndefined()
})

test('trusts the receipt numbers when both were read', () => {
  const numbered = { ...kept, number: '2026-0042' }
  // A name read differently from the same receipt.
  expect(findDuplicate(newOne({ number: '2026-0042', organization: 'Croix Rouge française' }), [numbered])).toBe(
    numbered,
  )
  // Two gifts of the same amount on the same day, with their own receipts.
  expect(findDuplicate(newOne({ number: '2026-0043' }), [numbered])).toBeUndefined()
})

test('falls back on the donation when only one number was read', () => {
  expect(findDuplicate(newOne({ number: '2026-0042' }), [kept])).toBe(kept)
})

test('compares nothing that was not read', () => {
  expect(findDuplicate({ id: 'b' }, [kept])).toBeUndefined()
  expect(findDuplicate({ id: 'b', amountCents: 5000 }, [kept])).toBeUndefined()
  expect(findDuplicate({ id: 'b', amountCents: 5000, date: '2026-03-12' }, [kept])).toBeUndefined()
  expect(findDuplicate(newOne({}), [{ id: 'c', amountCents: 5000, date: '2026-03-12' }])).toBeUndefined()
})

test('spots a draft read like a kept receipt', () => {
  expect(findDuplicate({ id: 'b', organization: 'Croix-Rouge', amountCents: 5000, date: '2026-03-12' }, [kept])).toBe(
    kept,
  )
})

test('tells apart the gifts of a summary receipt, which share its number', () => {
  const numbered = { ...kept, number: 'RR-7' }
  expect(findDuplicate(newOne({ number: 'RR-7', date: '2026-04-12' }), [numbered])).toBeUndefined()
  expect(findDuplicate({ id: 'b', number: 'RR-7', amountCents: 5000 }, [numbered])).toBe(numbered)
})
