import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import type { Receipt } from '#lib/receipts/store.ts'
import ReceiptForm from './ReceiptForm.svelte'

const existing: Receipt = {
  id: 'r1',
  organization: 'Croix-Rouge',
  kind: 'personsInNeed',
  amountCents: 1250,
  date: '2025-03-01',
  file: { name: 'recu.pdf', type: 'application/pdf', bytes: new ArrayBuffer(4) },
}

async function fill(amount: string, kind = 'Aide aux personnes en difficulté (75 %)') {
  await page.getByLabelText('Organisme').fill('  Restos du cœur ')
  await page.getByLabelText('Montant du don, en euros').fill(amount)
  await page.getByLabelText('Date du don').fill('2025-11-02')
  await page.getByRole('radio', { name: kind }).click()
}

const submit = () => page.getByRole('button', { name: 'Enregistrer' }).click()

test('hands over a new receipt with its file', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { onsave } })
  const file = new File(['%PDF'], 'recu.pdf', { type: 'application/pdf' })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), file)
  await fill('12,50')
  await submit()

  await vi.waitFor(() => expect(onsave).toHaveBeenCalledOnce())
  const [[receipt]] = onsave.mock.calls as unknown as [[Receipt]]
  expect(receipt).toMatchObject({
    organization: 'Restos du cœur',
    amountCents: 1250,
    date: '2025-11-02',
    kind: 'personsInNeed',
    file: { name: 'recu.pdf', type: 'application/pdf' },
  })
  expect(receipt.id).toMatch(/^[\da-f-]{36}$/u)
})

test('hands over a receipt typed by hand, without file', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { onsave } })
  await page.getByRole('radio', { name: 'Aide aux personnes en difficulté (75 %)' }).click()
  await fill('50', 'Intérêt général (66 %)')
  await submit()
  await vi.waitFor(() =>
    expect(onsave).toHaveBeenCalledWith(expect.objectContaining({ kind: 'generalInterest', file: undefined })),
  )
})

test('starts from the receipt being corrected and keeps its id and file', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { receipt: existing, onsave } })
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('Croix-Rouge')
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveValue('12,50')
  await expect.element(page.getByLabelText('Date du don')).toHaveValue('2025-03-01')
  await expect.element(page.getByRole('radio', { name: 'Aide aux personnes en difficulté (75 %)' })).toBeChecked()
  await expect
    .element(page.getByText('Fichier actuel : recu.pdf. Choisis-en un autre pour le remplacer.'))
    .toBeVisible()

  await page.getByLabelText('Montant du don, en euros').fill('15')
  await submit()
  await vi.waitFor(() => expect(onsave).toHaveBeenCalledWith({ ...existing, amountCents: 1500 }))
})

test('replaces the file of the receipt being corrected', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { receipt: existing, onsave } })
  await userEvent.upload(
    page.getByLabelText('Ton reçu : photo, PDF ou capture'),
    new File(['img'], 'photo.jpg', { type: 'image/jpeg' }),
  )
  await submit()
  await vi.waitFor(() => expect(onsave).toHaveBeenCalledOnce())
  const [[receipt]] = onsave.mock.calls as unknown as [[Receipt]]
  expect(receipt).toMatchObject({ id: 'r1', file: { name: 'photo.jpg', type: 'image/jpeg' } })
})

test('explains an amount it cannot read, and hands over nothing', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { onsave } })
  await fill('douze')
  await submit()
  await expect.element(page.getByText('Indique un montant en euros, par exemple 50 ou 12,50.')).toBeVisible()
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveAttribute('aria-invalid', 'true')
  expect(onsave).not.toHaveBeenCalled()
})

test('says so when the receipt could not be kept', async () => {
  await render(ReceiptForm, { props: { onsave: () => Promise.reject(new DOMException('', 'QuotaExceededError')) } })
  await fill('50')
  await submit()
  await expect.element(page.getByText(/^Ton reçu n'a pas pu être enregistré sur cet appareil/)).toBeVisible()
})

test('offers a way back to the recap', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  await expect.element(page.getByRole('link', { name: 'Annuler' })).toHaveAttribute('href', '/')
})
