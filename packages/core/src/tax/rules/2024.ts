// Donations paid in 2024, declared in spring 2025.
import type { TaxYearRules } from '../types.ts'
import { claimDeadline, confirmed, EXPLAIN, GENERAL, GUIDE, partyCeiling, WHAT } from './common.ts'

// Brochure pratique IR 2025, 2042 RICI, dons.
const BROCHURE =
  'https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2025/pdf_som/13-RICI_2042_227a246.pdf'
const source = confirmed(BROCHURE)
const YEAR = { from: '2024-01-01', to: '2024-12-31' }

export const rules2024: TaxYearRules = {
  taxYear: 2024,
  declaredIn: 2025,
  version: '2024.1',
  // Notice 2042 of 2025: « départements 55 à 976 : au plus tard le 5 juin 2025 ».
  declarationDeadline: {
    date: '2025-06-05',
    source: confirmed('https://www.impots.gouv.fr/sites/default/files/formulaires/2042/2025/2042_5104.pdf'),
  },
  claimDeadline: claimDeadline(2024),
  general: GENERAL,
  partyCeiling: partyCeiling(BROCHURE),
  schemes: [
    {
      kind: 'personsInNeed',
      european: false,
      ...YEAR,
      box: '7UD',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 100_000),
      source,
    },
    {
      kind: 'religiousHeritage',
      european: false,
      ...YEAR,
      box: '7UJ',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.religiousHeritage, 100_000),
      source,
    },
    // From 14 December 2024 (loi n° 2025-176 d'urgence pour Mayotte, art. 24).
    {
      kind: 'mayotte',
      european: false,
      from: '2024-12-14',
      to: '2024-12-31',
      box: '7UO',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.mayotte, 200_000),
      source,
    },
    // Victims of domestic violence fall under the general rate in 2024.
    {
      kind: 'domesticViolence',
      european: false,
      ...YEAR,
      box: '7UF',
      ratePercent: 66,
      explanation: EXPLAIN.general,
      source,
    },
    {
      kind: 'generalInterest',
      european: false,
      ...YEAR,
      box: '7UF',
      ratePercent: 66,
      explanation: EXPLAIN.general,
      source,
    },
    {
      kind: 'politicalParty',
      european: false,
      ...YEAR,
      box: '7UH',
      ratePercent: 66,
      explanation: EXPLAIN.party,
      source,
    },
    {
      kind: 'personsInNeed',
      european: true,
      ...YEAR,
      box: '7VA',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 100_000) + EXPLAIN.european,
      source,
    },
    {
      kind: 'generalInterest',
      european: true,
      ...YEAR,
      box: '7VC',
      ratePercent: 66,
      explanation: EXPLAIN.general + EXPLAIN.european,
      source,
    },
  ],
  ceilings: [
    { boxes: ['7UD', '7VA'], amountCents: 100_000, source },
    { boxes: ['7UJ'], amountCents: 100_000, source },
    { boxes: ['7UO'], amountCents: 200_000, source },
  ],
  guide: GUIDE,
}
