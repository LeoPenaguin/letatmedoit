import type { TaxYearRules } from '#lib/tax/types.ts'

// Sources:
// - CGI art. 200 (1 and 1 ter); 1 000 € ceiling for the incomes of 2020 to 2026: loi n° 2023-1322 du 29 décembre 2023,
//   art. 15. BOFiP BOI-IR-RICI-250-30-20240702, § 30 and § 35 (worked example for 2023).
//   https://bofip.impots.gouv.fr/bofip/5873-PGP.html/identifiant=BOI-IR-RICI-250-30-20240702
// - Boxes 7UF and 7UD: form 2042 RICI of the 2024 declaration.
export const rules2023: TaxYearRules = {
  taxYear: 2023,
  provisional: false,
  generalInterest: { box: '7UF', ratePercent: 66, incomeLimitPercent: 20 },
  personsInNeed: {
    ratePercent: 75,
    ceilingCents: 100_000,
    periods: [{ box: '7UD', from: '2023-01-01', to: '2023-12-31' }],
  },
}
