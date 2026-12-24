// Donations paid in 2025, declared in spring 2026.
import type { TaxYearRules } from '../types.ts'
import { claimDeadline, confirmed, EXPLAIN, GENERAL, GUIDE, partyCeiling, WHAT } from './common.ts'

// Brochure pratique IR 2026, 2042 RICI, dons.
const BROCHURE =
  'https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/13-RICI_2042_237a256.pdf'
const source = confirmed(BROCHURE)
const YEAR = { from: '2025-01-01', to: '2025-12-31' }
// Loi de finances pour 2026, art. 28: 2 000 € from 14 October 2025, with 1 000 € kept for what was paid before.
const BEFORE = { from: '2025-01-01', to: '2025-10-13' }
const AFTER = { from: '2025-10-14', to: '2025-12-31' }
const CORRECTION =
  'https://www.impots.gouv.fr/particulier/questions/je-veux-corriger-la-declaration-que-jai-deja-deposee-comment-proceder'

export const rules2025: TaxYearRules = {
  taxYear: 2025,
  declaredIn: 2026,
  version: '2025.1',
  // « jeudi 4 juin 2026 pour les départements n° 55 à 974 et 976 ».
  declarationDeadline: {
    date: '2026-06-04',
    source: confirmed(
      'https://www.impots.gouv.fr/particulier/questions/jusqua-quelle-date-puis-je-modifier-ma-declaration-de-revenus',
    ),
  },
  // « 29 juillet au 30 novembre 2026 inclus ».
  onlineCorrection: { from: '2026-07-29', to: '2026-11-30', source: confirmed(CORRECTION) },
  claimDeadline: claimDeadline(2025),
  general: GENERAL,
  partyCeiling: partyCeiling(BROCHURE),
  schemes: [
    {
      kind: 'personsInNeed',
      european: false,
      ...BEFORE,
      box: '7UD',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 200_000),
      source,
    },
    {
      kind: 'personsInNeed',
      european: false,
      ...AFTER,
      box: '7UQ',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 200_000),
      source,
    },
    // At 75 % from 15 February 2025 (loi de finances pour 2025, art. 5); before, a general-interest donation.
    {
      kind: 'domesticViolence',
      european: false,
      from: '2025-01-01',
      to: '2025-02-14',
      box: '7UF',
      ratePercent: 66,
      explanation: EXPLAIN.general,
      source,
    },
    {
      kind: 'domesticViolence',
      european: false,
      from: '2025-02-15',
      to: '2025-10-13',
      box: '7UD',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.domesticViolence, 200_000),
      source,
    },
    {
      kind: 'domesticViolence',
      european: false,
      ...AFTER,
      box: '7UQ',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.domesticViolence, 200_000),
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
    // « versements effectués entre le 1.1 et le 17.05.2025 », loi n° 2025-176 d'urgence pour Mayotte, art. 24.
    {
      kind: 'mayotte',
      european: false,
      from: '2025-01-01',
      to: '2025-05-17',
      box: '7UO',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.mayotte, 200_000),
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
      ...BEFORE,
      box: '7VA',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 200_000) + EXPLAIN.european,
      source,
    },
    {
      kind: 'personsInNeed',
      european: true,
      ...AFTER,
      box: '7VM',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 200_000) + EXPLAIN.european,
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
  // « Cette limite est commune aux dons versés à des organismes établis en France. »
  ceilings: [
    { boxes: ['7UD', '7VA'], amountCents: 100_000, source },
    { boxes: ['7UD', '7VA', '7UQ', '7VM'], amountCents: 200_000, source },
    { boxes: ['7UJ'], amountCents: 100_000, source },
    { boxes: ['7UO'], amountCents: 200_000, source },
  ],
  guide: GUIDE,
}
