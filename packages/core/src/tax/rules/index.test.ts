import { describe, expect, test } from 'vitest'
import type { Source, TaxYearRules } from '../types.ts'
import { RULES, rulesFor } from './index.ts'

const sourcesOf = (rules: TaxYearRules): Source[] => [
  rules.general.source,
  rules.partyCeiling.source,
  rules.claimDeadline.source,
  rules.guide.source,
  ...[rules.declarationDeadline, rules.onlineCorrection].flatMap((dated) => (dated ? [dated.source] : [])),
  ...rules.schemes.map((scheme) => scheme.source),
  ...rules.ceilings.map((ceiling) => ceiling.source),
]

describe.each(RULES.map((rules) => [rules.taxYear, rules] as const))('%i', (taxYear, rules) => {
  test('cites an official source, read again on a given day, for every value', () => {
    for (const source of sourcesOf(rules)) {
      expect(source.url).toMatch(/^https:\/\/[^/]*(impots|gouv|assemblee-nationale)\.fr\//)
      expect(source.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      if (source.status === 'provisional') expect(source.note).toBeTruthy()
    }
  })

  test('is declared the next year', () => {
    expect(rules.declaredIn).toBe(taxYear + 1)
    expect(rules.declarationDeadline?.date ?? String(taxYear + 1)).toMatch(new RegExp(`^${String(taxYear + 1)}`))
  })

  test('dates every scheme inside the year, with one scheme a day for each kind', () => {
    for (const scheme of rules.schemes) {
      expect(scheme.from <= scheme.to).toBe(true)
      expect(scheme.from.startsWith(String(taxYear)) && scheme.to.startsWith(String(taxYear))).toBe(true)
      const overlapping = rules.schemes.filter(
        (other) =>
          other.kind === scheme.kind &&
          other.european === scheme.european &&
          other.from <= scheme.to &&
          scheme.from <= other.to,
      )
      expect(overlapping).toEqual([scheme])
    }
  })

  test('puts every donation at the higher rate under a ceiling', () => {
    const capped = new Set(rules.ceilings.flatMap((ceiling) => ceiling.boxes))
    const higher = rules.schemes.filter((scheme) => scheme.ratePercent !== rules.general.ratePercent)
    expect(higher.filter((scheme) => !capped.has(scheme.box))).toEqual([])
  })

  test('gives one rate to each box', () => {
    for (const scheme of rules.schemes) {
      const rates = rules.schemes.filter((other) => other.box === scheme.box).map((other) => other.ratePercent)
      expect(new Set(rates).size).toBe(1)
    }
  })

  test('nests its ceilings or keeps them apart', () => {
    for (const ceiling of rules.ceilings) {
      for (const other of rules.ceilings) {
        const shared = ceiling.boxes.filter((box) => other.boxes.includes(box)).length
        expect([0, ceiling.boxes.length, other.boxes.length]).toContain(shared)
      }
    }
  })
})

test('marks as provisional only the year whose form is not out', () => {
  const provisional = RULES.filter((rules) => rules.schemes.some((scheme) => scheme.source.status === 'provisional'))
  expect(provisional.map((rules) => rules.taxYear)).toEqual([2026])
})

test('has no rules for a year it does not know', () => {
  expect(rulesFor(2022)).toBeUndefined()
})
