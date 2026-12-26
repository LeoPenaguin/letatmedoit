// Pieces of rules that held for every year below, shared to write them once. A year whose rule differs writes its
// own: a change here must stay true for every year that uses it.
import type { Guide, Source } from '../types.ts'

const CHECKED_ON = '2026-12-24'

export const confirmed = (url: string, note?: string): Source => ({
  url,
  checkedOn: CHECKED_ON,
  status: 'confirmed',
  note,
})
export const provisional = (url: string, note: string): Source => ({
  url,
  checkedOn: CHECKED_ON,
  status: 'provisional',
  note,
})

// CGI art. 200, 1: 66 %, within 20 % of the taxable income. BOFiP BOI-IR-RICI-250-30, § 1.
export const GENERAL = {
  ratePercent: 66,
  incomeLimitPercent: 20,
  source: confirmed('https://bofip.impots.gouv.fr/bofip/5873-PGP.html/identifiant=BOI-IR-RICI-250-30-20260706'),
}

// 15 000 € per household and per year; the excess is not carried over. Brochure pratique, 2042 RICI, every year.
export const partyCeiling = (url: string) => ({ amountCents: 1_500_000, source: confirmed(url) })

// A claim is possible until 31 December of the second year after the tax is collected, which is the year of the
// declaration in the usual case: the date written on the tax notice prevails for a very late declaration.
export const claimDeadline = (taxYear: number) => ({
  date: `${String(taxYear + 3)}-12-31`,
  source: confirmed(
    'https://www.impots.gouv.fr/particulier/delais-de-reclamation',
    "Suppose l'impôt mis en recouvrement l'année de la déclaration : sinon, la date de l'avis d'impôt compte.",
  ),
})

const GUIDE_SOURCE = confirmed(
  'https://www.plus.transformation.gouv.fr/experiences/6018316_declaration-dons',
  [
    'Étapes : réponse des impôts à un usager, 29 avril 2025.',
    'Déclaration automatique : https://www.impots.gouv.fr/particulier/questions/quest-ce-que-la-declaration-automatique-suis-je-eligible',
    'Correction et réclamation : https://www.impots.gouv.fr/particulier/questions/jusqua-quelle-date-puis-je-modifier-ma-declaration-de-revenus',
    'Justificatifs, § 250 et 270 : https://bofip.impots.gouv.fr/bofip/5874-PGP.html/identifiant=BOI-IR-RICI-250-40-20120912',
  ].join(' '),
)

export const GUIDE: Guide = {
  declare: [
    {
      text: 'Ouvrez votre déclaration en ligne sur impots.gouv.fr. Même si vous avez droit à la déclaration automatique, vos dons n’y sont pas : il faut les ajouter.',
      needs: 'site',
    },
    {
      text: 'À l’étape 3, dans la partie « Charges », cochez « Réductions et crédits d’impôt », puis cliquez sur « Suivant ». Vous pouvez aussi taper le numéro de la case dans la recherche.',
    },
    { text: 'Recopiez les sommes ci-dessus dans les cases.' },
  ],
  correctOnline: [
    {
      text: 'Connectez-vous à votre espace sur impots.gouv.fr et cliquez sur « Accédez à la correction en ligne ».',
      needs: 'site',
    },
    { text: 'Ajoutez les sommes ci-dessus dans les cases, puis validez.' },
  ],
  claim: [
    {
      text: 'Connectez-vous à votre espace sur impots.gouv.fr et ouvrez la messagerie sécurisée.',
      needs: 'site',
    },
    { text: 'Cliquez sur « Écrire », puis « Réclamation, contestation », puis « Impôt sur le revenu ».' },
    { text: 'Collez ce message.', needs: 'message' },
    { text: 'Joignez vos reçus, puis envoyez.', needs: 'receipts' },
  ],
  // BOFiP § 250: the three years that follow the one the tax is due for, i.e. the year of the donations.
  proofs:
    'Vous n’envoyez rien avec votre déclaration. Gardez vos reçus pour les montrer si les impôts vous les demandent, au moins jusqu’au 31 décembre de la troisième année après celle de vos dons, et plus longtemps si une partie est reportée sur les années suivantes.',
  source: GUIDE_SOURCE,
}

const euros = (cents: number) => `${new Intl.NumberFormat('fr-FR').format(cents / 100)} €`

// The « Pourquoi ? » of each scheme, in two sentences at most.
export const EXPLAIN = {
  general:
    'Un don à un organisme d’intérêt général baisse votre impôt de 66 % de son montant, dans la limite de 20 % de votre revenu imposable.',
  party:
    'Un don ou une cotisation à un parti baisse votre impôt de 66 %, jusqu’à 15 000 € par foyer et par an. Au-delà, rien n’est compté.',
  higher: (what: string, ceilingCents: number) =>
    `Un don ${what} baisse votre impôt de 75 %, jusqu’à ${euros(ceilingCents)} de dons dans l’année. Au-delà, c’est 66 %.`,
  european: ' L’organisme est établi dans un autre pays européen : ses dons ont leur propre case.',
}

export const WHAT = {
  personsInNeed: 'qui aide des personnes en difficulté (repas, logement ou soins gratuits)',
  domesticViolence: 'qui aide gratuitement des victimes de violences domestiques',
  religiousHeritage: 'pour sauver un édifice religieux d’une petite commune',
  mayotte: 'pour aider Mayotte après le cyclone Chido',
  chambord: 'pour restaurer le château de Chambord',
}
