// Donations paid in 2023, declared in spring 2024.
import type { TaxYearRules } from '../types.ts'
import { claimDeadline, confirmed, EXPLAIN, GENERAL, GUIDE, partyCeiling, WHAT } from './common.ts'

// Brochure pratique IR 2024, 2042 RICI, dons.
const BROCHURE =
  'https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2024/pdf_som/13-RICI_2042_231a249.pdf'
const source = confirmed(BROCHURE)
const YEAR = { from: '2023-01-01', to: '2023-12-31' }

export const rules2023: TaxYearRules = {
  taxYear: 2023,
  declaredIn: 2024,
  version: '2023.1',
  // Notice 2042 of 2024: « départements 55 à 976 : au plus tard le 6 juin 2024 ».
  declarationDeadline: {
    date: '2024-06-06',
    source: confirmed('https://www.impots.gouv.fr/sites/default/files/formulaires/2042/2024/2042_4757.pdf'),
  },
  claimDeadline: claimDeadline(2023),
  general: GENERAL,
  partyCeiling: partyCeiling(BROCHURE),
  schemes: [
    // « Portez case 7UD les sommes versées en 2023, à des organismes d'aide aux personnes en difficulté ou organismes
    // luttant contre les violences domestiques » : both at 75 %, under one ceiling.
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
      kind: 'domesticViolence',
      european: false,
      ...YEAR,
      box: '7UD',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.domesticViolence, 100_000),
      source,
    },
    // From 15 September 2023 only: before, the general rate.
    {
      kind: 'religiousHeritage',
      european: false,
      from: '2023-01-01',
      to: '2023-09-14',
      box: '7UF',
      ratePercent: 66,
      explanation: EXPLAIN.general,
      source,
    },
    {
      kind: 'religiousHeritage',
      european: false,
      from: '2023-09-15',
      to: '2023-12-31',
      box: '7UJ',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.religiousHeritage, 100_000),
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
  ],
  guide: GUIDE,
}
