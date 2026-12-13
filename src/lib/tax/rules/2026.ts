import type { TaxYearRules } from '#lib/tax/types.ts'

// Sources:
// - CGI art. 200 (1 and 1 ter). 2 000 € ceiling over the whole year: loi n° 2026-103 du 19 février 2026, art. 28.
//   BOFiP BOI-IR-RICI-250-30-20260706, § 30. https://bofip.impots.gouv.fr/bofip/5873-PGP.html
//   service-public.gouv.fr, checked 15 April 2026: « La limite de 2 000 € s'applique au montant total des dons
//   effectués dans l'année. » https://www.service-public.gouv.fr/particuliers/vosdroits/F426
// - Boxes: the 2027 form is not out yet. 7UF and 7UD assumed; check them when it is published (April 2027).
// - Declaration deadline: not announced yet. 3 June 2027 assumed (first Thursday of June, as in recent years).
export const rules2026: TaxYearRules = {
  taxYear: 2026,
  provisional: true,
  declarationDeadline: '2027-06-03',
  generalInterest: { box: '7UF', ratePercent: 66, incomeLimitPercent: 20 },
  personsInNeed: {
    ratePercent: 75,
    ceilingCents: 200_000,
    periods: [{ box: '7UD', from: '2026-01-01', to: '2026-12-31' }],
  },
}
