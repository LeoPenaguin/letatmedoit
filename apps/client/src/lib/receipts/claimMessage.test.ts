import { formatEuros } from '@letatmedoit/core/format/format.ts'
import { summarizeYears } from '@letatmedoit/core/tax/years.ts'
import { expect, test } from 'vitest'
import { claimMessage } from './claimMessage.ts'

test('drafts the claim with the boxes and every donation', () => {
  const [year] = summarizeYears(
    [
      {
        id: 'a',
        organization: 'Croix-Rouge',
        amountCents: 5000,
        date: '2025-03-12',
        kind: 'generalInterest',
        kindToConfirm: false,
        european: false,
      },
    ],
    '2026-12-24',
    new Set(),
  )
  expect(claimMessage(year)).toBe(
    [
      'Bonjour,',
      "J'ai oublié de déclarer des dons faits en 2025 dans ma déclaration de revenus de 2026. Pouvez-vous les prendre en compte ?",
      `Les montants à ajouter :\n- case 7UF : ${formatEuros(5000)}`,
      `Les dons :\n- Croix-Rouge, 12 mars 2025, ${formatEuros(5000)}`,
      'Les reçus sont en pièces jointes.',
      'Merci !',
    ].join('\n\n'),
  )
})
