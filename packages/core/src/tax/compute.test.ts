import { describe, expect, test } from 'vitest'
import { computeTaxYear, type Donation, donationReduction } from './compute.ts'
import type { DonationKind } from './kinds.ts'
import { rulesFor } from './rules/index.ts'

const rules = (taxYear: number) => {
  const found = rulesFor(taxYear)
  if (!found) throw new Error(`No rules for ${String(taxYear)}`)
  return found
}
const euros = (amount: number) => Math.round(amount * 100)
const donation = (kind: DonationKind, amount: number, date: string, european = false): Donation => ({
  kind,
  european,
  amountCents: euros(amount),
  date,
})

// BOFiP BOI-IR-RICI-250-30-20260706, § 1: 12 000 € to general-interest bodies, 50 000 € of taxable income.
test.each([2023, 2024, 2025, 2026])('matches the official example of the 20 %% income limit in %i', (taxYear) => {
  const result = computeTaxYear(
    [donation('generalInterest', 12_000, `${String(taxYear)}-05-02`)],
    rules(taxYear),
    euros(50_000),
  )
  expect(result.reductionCents).toBe(euros(6_600))
  expect(result.carryOverCents).toBe(euros(2_000))
})

// BOFiP BOI-IR-RICI-250-30-20260706, § 35: 8 000 € for free meals, 5 000 € for victims of domestic violence.
test('matches the official example of the 75 % rate in 2026', () => {
  const result = computeTaxYear(
    [donation('personsInNeed', 8_000, '2026-03-01'), donation('domesticViolence', 5_000, '2026-04-01')],
    rules(2026),
    euros(50_000),
  )
  expect(result.boxes).toEqual([{ box: '7UD', amountCents: euros(13_000) }])
  expect(result.reductionCents).toBe(euros(8_100))
  expect(result.carryOverCents).toBe(euros(1_000))
})

describe('2025, brochure pratique IR 2026', () => {
  test('splits the 75 % donations between 7UD and 7UQ around 14 October', () => {
    const result = computeTaxYear(
      [donation('personsInNeed', 1_500, '2025-10-13'), donation('personsInNeed', 800, '2025-10-14')],
      rules(2025),
    )
    expect(result.boxes).toEqual([
      { box: '7UD', amountCents: euros(1_500) },
      { box: '7UQ', amountCents: euros(800) },
    ])
    // 1 000 € before 14 October, then 800 € more: the other 500 € at 66 %.
    expect(result.reductionCents).toBe(euros(0.75 * 1_800 + 0.66 * 500))
  })

  test('caps the 75 % donations at 2 000 € over the year, European bodies included', () => {
    const result = computeTaxYear(
      [donation('personsInNeed', 1_500, '2025-11-01'), donation('personsInNeed', 1_000, '2025-12-01', true)],
      rules(2025),
    )
    expect(result.boxes).toEqual([
      { box: '7UQ', amountCents: euros(1_500) },
      { box: '7VM', amountCents: euros(1_000) },
    ])
    expect(result.reductionCents).toBe(euros(0.75 * 2_000 + 0.66 * 500))
  })

  test('counts domestic violence at 66 % until 14 February, then at 75 %', () => {
    const result = computeTaxYear(
      [donation('domesticViolence', 100, '2025-02-14'), donation('domesticViolence', 100, '2025-02-15')],
      rules(2025),
    )
    expect(result.boxes).toEqual([
      { box: '7UD', amountCents: euros(100) },
      { box: '7UF', amountCents: euros(100) },
    ])
    expect(result.reductionCents).toBe(euros(75 + 66))
  })

  test('gives Mayotte and religious heritage their own ceilings', () => {
    const result = computeTaxYear(
      [donation('mayotte', 2_500, '2025-05-17'), donation('religiousHeritage', 1_200, '2025-06-01')],
      rules(2025),
    )
    expect(result.reductionCents).toBe(euros(0.75 * 3_000 + 0.66 * 700))
  })
})

test('starts religious heritage at 75 % on 15 September 2023', () => {
  const result = computeTaxYear(
    [donation('religiousHeritage', 100, '2023-09-14'), donation('religiousHeritage', 100, '2023-09-15')],
    rules(2023),
  )
  expect(result.boxes).toEqual([
    { box: '7UF', amountCents: euros(100) },
    { box: '7UJ', amountCents: euros(100) },
  ])
})

test('puts Chambord in 7UQ in 2026', () => {
  const result = computeTaxYear([donation('chambord', 1_100, '2026-07-14')], rules(2026))
  expect(result.boxes).toEqual([{ box: '7UQ', amountCents: euros(1_100) }])
  expect(result.reductionCents).toBe(euros(750 + 66))
})

// Brochure pratique IR 2026, 2042 RICI: 15 000 € per household, the excess is not carried over.
test('caps party donations at 15 000 € and loses the excess', () => {
  const result = computeTaxYear([donation('politicalParty', 16_000, '2025-04-01')], rules(2025))
  expect(result.boxes).toEqual([{ box: '7UH', amountCents: euros(16_000) }])
  expect(result.reductionCents).toBe(euros(0.66 * 15_000))
  expect(result.carryOverCents).toBe(0)
})

test('counts party donations within the 20 % income limit', () => {
  const result = computeTaxYear(
    [donation('politicalParty', 600, '2024-04-01'), donation('generalInterest', 600, '2024-05-01')],
    rules(2024),
    euros(5_000),
  )
  expect(result.reductionCents).toBe(euros(0.66 * 1_000))
  expect(result.carryOverCents).toBe(euros(200))
})

test('rounds each box total to the euro, once', () => {
  const result = computeTaxYear(
    [donation('generalInterest', 10.4, '2024-05-05'), donation('generalInterest', 10.4, '2024-06-05')],
    rules(2024),
  )
  // 20,80 € declared as 21 €, then 66 % of 21 €.
  expect(result.boxes).toEqual([{ box: '7UF', amountCents: euros(21) }])
  expect(result.reductionCents).toBe(euros(13.86))
})

test('keeps aside a donation it has no rule for, without failing', () => {
  const european = donation('domesticViolence', 50, '2025-03-01', true)
  const result = computeTaxYear([european, donation('generalInterest', 100, '2025-03-01')], rules(2025))
  expect(result.uncomputed).toEqual([european])
  expect(result.reductionCents).toBe(euros(66))
})

test('has nothing to declare without donations', () => {
  expect(computeTaxYear([], rules(2024))).toEqual({ boxes: [], reductionCents: 0, carryOverCents: 0, uncomputed: [] })
})

test('counts religious heritage at the general rate again in 2026', () => {
  const result = computeTaxYear([donation('religiousHeritage', 100, '2026-03-01')], rules(2026))
  expect(result.boxes).toEqual([{ box: '7UF', amountCents: euros(100) }])
})

test('gives what one donation is worth at its own rate, and nothing without a rule', () => {
  const gift = donation('personsInNeed', 120.5, '2026-12-12')
  expect(donationReduction(gift, rules(2026))).toBe(9038)
  expect(donationReduction({ ...gift, kind: 'mayotte' }, rules(2026))).toBeUndefined()
})
