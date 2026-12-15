import { describe, expect, test } from 'vitest'
import { boxOf, computeTaxYear } from './compute.ts'
import { rulesFor } from './rules/index.ts'
import type { Donation, DonationKind } from './types.ts'

const rules = (taxYear: number) => rulesFor(taxYear)!
const euros = (amount: number) => Math.round(amount * 100)
const donation = (kind: DonationKind, amount: number, date: string): Donation => ({
  kind,
  amountCents: euros(amount),
  date,
})

describe('2023', () => {
  // BOFiP BOI-IR-RICI-250-30-20240702, § 35: 12 000 € of donations, 50 000 € of taxable income.
  test('matches the worked example of the tax doctrine', () => {
    const result = computeTaxYear([donation('personsInNeed', 12_000, '2023-03-01')], rules(2023), euros(50_000))
    expect(result.reductionCents).toBe(euros(0.75 * 1_000 + 0.66 * 10_000))
    expect(result.carryOverCents).toBe(euros(1_000))
    expect(result.boxes).toEqual([{ box: '7UD', amountCents: euros(12_000) }])
  })
})

describe('2025', () => {
  test('splits the 75 % donations between 7UD and 7UQ around 14 October', () => {
    const result = computeTaxYear(
      [donation('personsInNeed', 1_500, '2025-10-13'), donation('personsInNeed', 800, '2025-10-14')],
      rules(2025),
    )
    expect(result.boxes).toEqual([
      { box: '7UD', amountCents: euros(1_500) },
      { box: '7UQ', amountCents: euros(800) },
    ])
    // 1 000 € sub-ceiling before 14 October: 1 000 + 800 at 75 %, the other 500 € at 66 %.
    expect(result.reductionCents).toBe(euros(0.75 * 1_800 + 0.66 * 500))
  })

  test('caps the 75 % donations at 2 000 € over the year', () => {
    const result = computeTaxYear([donation('personsInNeed', 2_500, '2025-12-01')], rules(2025))
    expect(result.reductionCents).toBe(euros(0.75 * 2_000 + 0.66 * 500))
  })
})

describe('2026', () => {
  test('puts each kind of donation in its own box', () => {
    const result = computeTaxYear(
      [
        donation('generalInterest', 200, '2026-02-10'),
        donation('generalInterest', 100, '2026-06-01'),
        donation('personsInNeed', 100, '2026-12-31'),
      ],
      rules(2026),
    )
    expect(result.boxes).toEqual([
      { box: '7UD', amountCents: euros(100) },
      { box: '7UF', amountCents: euros(300) },
    ])
    expect(result.reductionCents).toBe(euros(75 + 198))
    expect(result.carryOverCents).toBe(0)
  })
})

test('rounds the reduction to the cent', () => {
  const result = computeTaxYear([donation('generalInterest', 33.33, '2024-05-05')], rules(2024))
  expect(result.reductionCents).toBe(2200) // 66 % of 33,33 € = 21,9978 €
})

test('has nothing to declare without donations', () => {
  expect(computeTaxYear([], rules(2024))).toEqual({ boxes: [], reductionCents: 0, carryOverCents: 0 })
})

test('refuses a 75 % donation paid outside the tax year', () => {
  expect(() => computeTaxYear([donation('personsInNeed', 10, '2024-01-01')], rules(2025))).toThrow(
    'No box for a donation paid on 2024-01-01',
  )
})

describe('boxOf', () => {
  test('puts a general-interest donation in the general-interest box', () => {
    expect(boxOf(donation('generalInterest', 50, '2025-03-01'), rules(2025))).toBe('7UF')
  })

  test('puts a donation to persons in need in the box of its period', () => {
    expect(boxOf(donation('personsInNeed', 50, '2025-10-13'), rules(2025))).toBe('7UD')
    expect(boxOf(donation('personsInNeed', 50, '2025-10-14'), rules(2025))).toBe('7UQ')
  })
})
