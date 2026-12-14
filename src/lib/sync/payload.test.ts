import { expect, test } from 'vitest'
import type { Receipt } from '#lib/receipts/store.ts'
import { decodeReceipt, decodeYears, encodeReceipt, encodeYears } from './payload.ts'

const receipt: Receipt = {
  id: 'a',
  organization: 'WWF',
  kind: 'generalInterest',
  amountCents: 5000,
  date: '2026-03-12',
}

test('gives back a receipt and its file as they were', () => {
  const withFile = {
    ...receipt,
    file: { name: 'recu.pdf', type: 'application/pdf', bytes: new Uint8Array([1, 2, 3]).buffer },
  }
  expect(decodeReceipt(encodeReceipt(withFile))).toEqual(withFile)
  expect(decodeReceipt(encodeReceipt(receipt))).toEqual(receipt)
})

test('refuses a receipt written in an unknown format', () => {
  const future = new TextEncoder().encode(JSON.stringify({ ...receipt, format: 2 }))
  expect(() => decodeReceipt(future)).toThrow('Unknown receipt format')
})

test('gives back the declared years', () => {
  expect(decodeYears(encodeYears([2024, 2025]))).toEqual([2024, 2025])
})
