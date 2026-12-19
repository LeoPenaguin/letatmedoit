import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import type { OwedSummary } from '#lib/receipts/owed.ts'
import OwedFrame from './OwedFrame.svelte'

const summary: OwedSummary = {
  givenCents: 7783,
  totalCents: 4807,
  urgent: { taxYear: 2024, status: 'claimable', countdown: 'Plus que 378 jours.' },
}

test('cheers what was given, says what comes back, and the deadline that comes first', async () => {
  await render(OwedFrame, { props: { summary } })
  await expect.element(page.getByRole('heading', { level: 1, name: 'Tu as donné 77,83 €.' })).toBeVisible()
  await expect.element(page.getByText('48,07 €')).toBeVisible()
  await expect.element(page.getByText('Réclamer 2024 : plus que 378 jours.')).toBeVisible()
})

test('shows no countdown when no deadline is near', async () => {
  await render(OwedFrame, { props: { summary: { ...summary, urgent: undefined } } })
  await expect.element(page.getByText(/plus que/u)).not.toBeInTheDocument()
})

test('names the declaration when it is the next deadline', async () => {
  await render(OwedFrame, {
    props: { summary: { ...summary, urgent: { taxYear: 2025, status: 'toDeclare', countdown: "Plus qu'un jour." } } },
  })
  await expect.element(page.getByText("Déclarer 2025 : plus qu'un jour.")).toBeVisible()
})
