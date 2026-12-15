import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { beforeEach, expect, test, vi } from 'vitest'
import type { YearRecap } from '#lib/receipts/recap.ts'
import Page from './+page.svelte'

const result = {
  boxes: [
    { box: '7UF', amountCents: 15_000 },
    { box: '7UD', amountCents: 8000 },
  ],
  reductionCents: 15_900,
  carryOverCents: 0,
}
const recap = (status: YearRecap['status'], taxYear = 2025): YearRecap => ({
  taxYear,
  totalCents: 23_000,
  status,
  result,
  message: 'Le message du statut.',
  receipts: [],
})

const renderOn = async (date: Date, status: YearRecap['status'], taxYear?: number) => {
  vi.useFakeTimers({ now: date, toFake: ['Date'] })
  await render(Page, { props: { data: { recap: recap(status, taxYear), result }, params: { taxYear: '2025' } } })
}

beforeEach(() => () => vi.useRealTimers())

test('guides the spring declaration, with the amounts of each box', async () => {
  await renderOn(new Date(2026, 4, 2), 'toDeclare')
  await expect.element(page.getByRole('heading', { level: 1, name: 'Déclarer tes dons 2025, pas à pas' })).toBeVisible()
  await expect.element(page.getByText('Le message du statut.')).toBeVisible()
  await expect.element(page.getByText(/ouvre ta déclaration de revenus en ligne/u)).toBeVisible()
  await expect.element(page.getByText(/coche « Réductions et crédits d'impôt »/u)).toBeVisible()
  await expect.element(page.getByText('Case 7UF : 150,00 €')).toBeVisible()
  await expect.element(page.getByText('Case 7UD : 80,00 €')).toBeVisible()
  await expect.element(page.getByText("Tu n'envoies pas tes reçus : garde-les en cas de contrôle.")).toBeVisible()
})

test('guides the online correction while it is open', async () => {
  await renderOn(new Date(2026, 8, 10), 'claimable')
  await expect.element(page.getByText(/« Accéder à la\s+correction en ligne »/u)).toBeVisible()
  await expect.element(page.getByText('Case 7UF : 150,00 €')).toBeVisible()
  await expect.element(page.getByText(/nouvel avis d'impôt/u)).toBeVisible()
})

test('guides a claim through the secure messaging, with a message ready to copy', async () => {
  await renderOn(new Date(2026, 11, 15), 'claimable')
  await expect
    .element(page.getByText('Clique sur « Écrire », puis « Réclamation, contestation », puis « Impôt sur le revenu ».'))
    .toBeVisible()
  await expect.element(page.getByText("Choisis l'année des revenus 2025.")).toBeVisible()
  await expect
    .element(page.getByRole('blockquote'))
    .toHaveTextContent(
      "Bonjour, j'ai oublié de déclarer des dons faits en 2025. Je demande la réduction d'impôt correspondante : case 7UF : 150,00 €, case 7UD : 80,00 €. Mes reçus sont joints. Merci.",
    )
  await expect.element(page.getByText('Garde aussi tes reçus de ton côté, en cas de contrôle.')).toBeVisible()
})
