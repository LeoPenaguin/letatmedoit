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
}

test('shows the total, the estimate, the status and the boxes to copy', async () => {
  await render(YearCard, { props: { recap, ondeclared: vi.fn() } })
  await expect.element(page.getByRole('heading', { name: 'Dons 2023' })).toBeVisible()
  await expect.element(page.getByText('150,00 € donnés')).toBeVisible()
  await expect.element(page.getByText('Réduction estimée : 99,00 €')).toBeVisible()
  await expect.element(page.getByText(recap.message)).toBeVisible()
  await expect.element(page.getByText('Case 7UF : 150,00 €')).toBeVisible()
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
  await expect.element(page.getByRole('button')).not.toBeInTheDocument()
})

test('shows no estimate for a year without rules', async () => {
  await render(YearCard, { props: { recap: { ...recap, result: undefined }, ondeclared: vi.fn() } })
  await expect.element(page.getByText('Réduction estimée')).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: "J'ai déclaré ces dons" })).toBeVisible()
})
