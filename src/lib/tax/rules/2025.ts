import type { TaxYearRules } from '#lib/tax/types.ts'

// Sources:
// - CGI art. 200 (1 and 1 ter). 2 000 € ceiling for payments from 14 October 2025: loi n° 2026-103 du 19 février 2026,
//   art. 28; 1 000 € sub-ceiling until 13 October 2025: loi n° 2025-127 du 14 février 2025, art. 6.
//   BOFiP BOI-IR-RICI-250-30-20260706, § 30 and § 35. https://bofip.impots.gouv.fr/bofip/5873-PGP.html
// - Boxes 7UF, 7UD (until 13 October) and 7UQ (from 14 October): impots.gouv.fr, updated 3 July 2026.
//   https://www.impots.gouv.fr/particulier/questions/jai-fait-des-dons-une-association-que-puis-je-deduire
//   Brochure pratique IR 2026, 2042 RICI: 7UQ « maximum 2 000 € y compris dons du 1.1 au 13.10.2025 ».
//   https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/13-RICI_2042_237a256.pdf
// - Declaration deadline: 4 June 2026 for départements 55 to 976 (online). impots.gouv.fr, 2026 calendar.
//   https://www.impots.gouv.fr/sites/default/files/media/cabcom/campagne_IR/2026/depliants/calendrier-2026.pdf
export const rules2025: TaxYearRules = {
  taxYear: 2025,
  provisional: false,
  declarationDeadline: '2026-06-04',
  generalInterest: { box: '7UF', ratePercent: 66, incomeLimitPercent: 20 },
  personsInNeed: {
    ratePercent: 75,
    ceilingCents: 200_000,
    periods: [
      { box: '7UD', from: '2025-01-01', to: '2025-10-13', ceilingCents: 100_000 },
      { box: '7UQ', from: '2025-10-14', to: '2025-12-31' },
    ],
  },
}
