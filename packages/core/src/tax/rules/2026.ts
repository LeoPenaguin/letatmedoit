// Donations paid in 2026, declared in spring 2027. The form and the brochure are not out: everything comes from the
// official simulator, and stays provisional until the 2027 brochure is read.
import type { TaxYearRules } from '../types.ts'
import { claimDeadline, EXPLAIN, GENERAL, GUIDE, provisional, WHAT } from './common.ts'

const SIMULATOR = 'https://simulateur-ir-ifi.impots.gouv.fr/calcul_impot/2027/aides/reductions.htm'
const source = provisional(
  SIMULATOR,
  'Simulateur 2027 : la brochure et le formulaire 2042 RICI de 2027 ne sont pas encore parus.',
)
const YEAR = { from: '2026-01-01', to: '2026-12-31' }

export const rules2026: TaxYearRules = {
  taxYear: 2026,
  declaredIn: 2027,
  version: '2026.1',
  // The 2027 deadlines are announced in the spring.
  claimDeadline: claimDeadline(2026),
  general: { ...GENERAL, source },
  partyCeiling: { amountCents: 1_500_000, source },
  schemes: [
    // « Indiquez en case 7UD les sommes versées à des organismes d'aide aux personnes en difficulté et aux organismes
    // luttant contre les violences domestiques. »
    {
      kind: 'personsInNeed',
      european: false,
      ...YEAR,
      box: '7UD',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.personsInNeed, 200_000),
      source,
    },
    {
      kind: 'domesticViolence',
      european: false,
      ...YEAR,
      box: '7UD',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.domesticViolence, 200_000),
      source,
    },
    // 7UQ meant persons in need after 14 October 2025: in 2026 it is Chambord.
    {
      kind: 'chambord',
      european: false,
      ...YEAR,
      box: '7UQ',
      ratePercent: 75,
      explanation: EXPLAIN.higher(WHAT.chambord, 100_000),
      source,
    },
    // The 75 % for religious heritage ended with 2025: the simulator has no 7UJ, so the general rate.
    {
      kind: 'religiousHeritage',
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
  ceilings: [
    // The simulator gives 2 000 € for each box; shared as in every year before, to check in the 2027 brochure.
    { boxes: ['7UD', '7VA'], amountCents: 200_000, source },
    { boxes: ['7UQ'], amountCents: 100_000, source },
  ],
  guide: GUIDE,
}
