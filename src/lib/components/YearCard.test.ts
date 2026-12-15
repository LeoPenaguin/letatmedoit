import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import type { YearRecap } from '#lib/receipts/recap.ts'
import YearCard from './YearCard.svelte'

const recap: YearRecap = {
  taxYear: 2023,
  totalCents: 15_000,
  status: 'claimable',
  result: { boxes: [{ box: '7UF', amountCents: 15_000 }], reductionCents: 9900, carryOverCents: 0 },
  message: "Pas encore déclaré ? Tu peux encore le réclamer jusqu'au 31 décembre 2026.",
  receipts: [
    { id: 'r2', organization: 'Croix-Rouge', kind: 'generalInterest', amountCents: 10_000, date: '2023-11-02' },
    { id: 'r1', organization: 'WWF', kind: 'generalInterest', amountCents: 5000, date: '2023-02-01' },
  ],
}

test('shows the total, the estimate, the status and the boxes to copy', async () => {
  await render(YearCard, { props: { recap, ondeclared: vi.fn() } })
  await expect.element(page.getByRole('heading', { name: 'Dons 2023' })).toBeVisible()
  await expect.element(page.getByText('150,00 € donnés')).toBeVisible()
  await expect.element(page.getByText('Réduction estimée : 99,00 €')).toBeVisible()
  await expect.element(page.getByText(recap.message)).toBeVisible()
  await expect.element(page.getByText('Case 7UF : 150,00 €')).toBeVisible()
})

test('lists the receipts of the year, each leading to its correction', async () => {
  await render(YearCard, { props: { recap, ondeclared: vi.fn() } })
  await page.getByText('2 reçus').click()
  await expect
    .element(page.getByRole('link', { name: 'Croix-Rouge · 100,00 € · 2 novembre 2023' }))
    .toHaveAttribute('href', '/recu/r2')
  await expect.element(page.getByRole('link', { name: /^WWF/ })).toHaveAttribute('href', '/recu/r1')
})

test('counts a single receipt in the singular', async () => {
  await render(YearCard, { props: { recap: { ...recap, receipts: recap.receipts.slice(0, 1) }, ondeclared: vi.fn() } })
  await expect.element(page.getByText('1 reçu', { exact: true })).toBeVisible()
})

test('calls back when the year is declared', async () => {
  const ondeclared = vi.fn()
  await render(YearCard, { props: { recap, ondeclared } })
  await page.getByRole('button', { name: "J'ai déclaré ces dons" }).click()
  expect(ondeclared).toHaveBeenCalledOnce()
})

test('has nothing to do once declared', async () => {
  await render(YearCard, { props: { recap: { ...recap, status: 'declared' }, ondeclared: vi.fn() } })
  await expect.element(page.getByText('Case 7UF')).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: "J'ai déclaré ces dons" })).not.toBeInTheDocument()
})

test('shows no estimate for a year without rules', async () => {
  await render(YearCard, { props: { recap: { ...recap, result: undefined }, ondeclared: vi.fn() } })
  await expect.element(page.getByText('Réduction estimée')).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: "J'ai déclaré ces dons" })).toBeVisible()
})

test('shows how many days are left, in words', async () => {
  await render(YearCard, { props: { recap: { ...recap, countdown: 'Plus que 17 jours.' }, ondeclared: vi.fn() } })
  await expect.element(page.getByText('Plus que 17 jours.')).toBeVisible()
})

test('leads to the step-by-step guide while there is something to do', async () => {
  await render(YearCard, { props: { recap, ondeclared: vi.fn() } })
  await expect
    .element(page.getByRole('link', { name: 'Comment faire, pas à pas' }))
    .toHaveAttribute('href', '/annee/2023')
})
