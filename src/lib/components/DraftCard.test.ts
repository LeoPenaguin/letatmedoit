import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test } from 'vitest'
import type { Draft } from '#lib/receipts/store.ts'
import DraftCard from './DraftCard.svelte'

const draft = (fields: Draft['fields']): Draft => ({
  id: 'd1',
  fields,
  file: { name: 'scan-mars.pdf', type: 'application/pdf', bytes: new ArrayBuffer(4) },
  createdAt: '2026-12-18T10:00:00Z',
})

test('shows what was read on the file, to check', async () => {
  await render(DraftCard, {
    props: { draft: draft({ organization: 'Restos du cœur', amountCents: 4000, date: '2026-03-02' }) },
  })
  await expect.element(page.getByRole('link', { name: 'Restos du cœur' })).toHaveAttribute('href', '/recu/brouillon/d1')
  await expect.element(page.getByText('40,00 €')).toBeVisible()
  await expect.element(page.getByText('Don du 2 mars 2026')).toBeVisible()
  await expect.element(page.getByText('scan-mars.pdf')).toBeVisible()
  await expect.element(page.getByText('À vérifier')).toBeVisible()
})

test('says what is left to fill when nothing was read', async () => {
  await render(DraftCard, { props: { draft: draft({}) } })
  await expect.element(page.getByRole('link', { name: 'Organisme à compléter' })).toBeVisible()
  await expect.element(page.getByText('? €')).toBeVisible()
  await expect.element(page.getByText('Date à compléter')).toBeVisible()
})
