import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import type { RecapReceipt } from '#lib/receipts/recap.ts'
import ReceiptCard from './ReceiptCard.svelte'

const receipt: RecapReceipt = {
  id: 'r1',
  organization: 'Restos du cœur',
  kind: 'personsInNeed',
  amountCents: 15_000,
  date: '2026-11-12',
  box: '7UD',
}

test('shows the donation, its date and the box it goes in', async () => {
  await render(ReceiptCard, { props: { receipt, label: 'À déclarer', done: false } })
  await expect.element(page.getByRole('heading', { level: 3, name: 'Restos du cœur' })).toBeVisible()
  await expect.element(page.getByText('150,00 €')).toBeVisible()
  await expect.element(page.getByText('Don du 12 novembre 2026')).toBeVisible()
  await expect.element(page.getByText('À déclarer')).toBeVisible()
  await expect.element(page.getByText('7UD')).toBeVisible()
})

test('opens the receipt from the whole card', async () => {
  await render(ReceiptCard, { props: { receipt, label: 'À déclarer', done: false } })
  await expect.element(page.getByRole('link', { name: 'Restos du cœur' })).toHaveAttribute('href', '/recu/r1')
})

test('hides the box once the year is done, or when it has none', async () => {
  await render(ReceiptCard, { props: { receipt, label: '[X] Déclaré', done: true } })
  await expect.element(page.getByText('7UD')).not.toBeInTheDocument()
  await render(ReceiptCard, { props: { receipt: { ...receipt, box: undefined }, label: 'À déclarer', done: false } })
  await expect.element(page.getByText('7UD')).not.toBeInTheDocument()
})
