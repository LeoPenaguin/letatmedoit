import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { expect, test, vi } from 'vitest'
import type { Receipt } from '#lib/receipts/store.ts'
import ReceiptForm from './ReceiptForm.svelte'
import generalInterestUrl from '../../test/receipts/cerfa-general-interest.pdf?url'
import notAReceiptUrl from '../../test/receipts/not-a-receipt.pdf?url'
import personsInNeedUrl from '../../test/receipts/cerfa-persons-in-need.pdf?url'

async function pdf(url: string) {
  const response = await fetch(url)
  return new File([await response.arrayBuffer()], 'recu.pdf', { type: 'application/pdf' })
}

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
  await vi.waitFor(() =>
    expect(onsave).toHaveBeenCalledWith({ ...existing, amountCents: 1500, updatedAt: expect.any(String) as string }),
  )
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

test('fills the form from a PDF receipt, and says so', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), await pdf(personsInNeedUrl))
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("J'ai prérempli ce que j'ai lu sur ton reçu : vérifie avant d'enregistrer.")
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('Les Paniers Solidaires')
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveValue('120,00')
  await expect.element(page.getByLabelText('Date du don')).toHaveValue('2025-11-05')
  await expect.element(page.getByRole('radio', { name: 'Aide aux personnes en difficulté (75 %)' })).toBeChecked()
})

test('keeps what is already typed when reading a receipt', async () => {
  await render(ReceiptForm, { props: { receipt: existing, onsave: vi.fn() } })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), await pdf(generalInterestUrl))
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("J'ai prérempli ce que j'ai lu sur ton reçu : vérifie avant d'enregistrer.")
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('Croix-Rouge')
  await expect.element(page.getByLabelText('Montant du don, en euros')).toHaveValue('12,50')
  await expect.element(page.getByLabelText('Date du don')).toHaveValue('2025-03-01')
  await expect.element(page.getByRole('radio', { name: 'Intérêt général (66 %)' })).toBeChecked()
})

test('says when a PDF holds nothing to read', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), await pdf(notAReceiptUrl))
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("Je n'ai rien trouvé à lire dans ce fichier : remplis les champs à la main.")
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('')
})

test('says when a file cannot be read yet', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  const input = page.getByLabelText('Ton reçu : photo, PDF ou capture')
  await userEvent.upload(input, new File(['img'], 'photo.jpg', { type: 'image/jpeg' }))
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("Je n'arrive pas à lire ce fichier : remplis les champs à la main.")
})

test('says when a PDF is damaged', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  const damaged = new File(['not a pdf'], 'recu.pdf', { type: 'application/pdf' })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), damaged)
  await expect
    .element(page.getByRole('status'))
    .toHaveTextContent("Je n'arrive pas à lire ce fichier : remplis les champs à la main.")
})

test('stays quiet when the file choice is cancelled', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  page
    .getByLabelText('Ton reçu : photo, PDF ou capture')
    .element()
    .dispatchEvent(new Event('change', { bubbles: true }))
  await expect.element(page.getByRole('status')).toHaveTextContent('')
})

test('opens the file kept with the receipt', async () => {
  await render(ReceiptForm, { props: { receipt: existing, onsave: vi.fn() } })
  const link = page.getByRole('link', { name: 'Ouvrir ton reçu' })
  await expect.element(link).toHaveAttribute('target', '_blank')
  const response = await fetch(link.element().getAttribute('href') ?? '')
  expect(response.headers.get('content-type')).toBe('application/pdf')
  expect((await response.arrayBuffer()).byteLength).toBe(4)
})

test('offers no file to open for a receipt typed by hand', async () => {
  await render(ReceiptForm, { props: { receipt: { ...existing, file: undefined }, onsave: vi.fn() } })
  await expect.element(page.getByRole('link', { name: 'Ouvrir ton reçu' })).not.toBeInTheDocument()
})

test('keeps the number read on the receipt', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { onsave } })
  await userEvent.upload(page.getByLabelText('Ton reçu : photo, PDF ou capture'), await pdf(personsInNeedUrl))
  await expect.element(page.getByLabelText('Organisme')).toHaveValue('Les Paniers Solidaires')
  await submit()
  await vi.waitFor(() => expect(onsave).toHaveBeenCalledWith(expect.objectContaining({ number: 'PS-2025-11873' })))
})

const dropZone = () => page.getByRole('group', { name: 'Dépôt du reçu' }).element()

function dragEvent(type: string, files: File[] = []) {
  const dataTransfer = new DataTransfer()
  for (const file of files) dataTransfer.items.add(file)
  return new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer })
}

test('reads a receipt dropped on the zone, as if it were chosen', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  await render(ReceiptForm, { props: { onsave } })
  dropZone().dispatchEvent(dragEvent('dragover'))
  await vi.waitFor(() => expect(dropZone()).toHaveClass('border-primary'))
  dropZone().dispatchEvent(dragEvent('drop', [await pdf(generalInterestUrl)]))
  await expect
    .element(page.getByLabelText('Organisme'), { timeout: 30_000 })
    .toHaveValue('Association Les Amis du Square')
  expect(dropZone()).not.toHaveClass('border-primary')
  await submit()
  await vi.waitFor(() =>
    expect(onsave).toHaveBeenCalledWith(
      expect.objectContaining({ file: expect.objectContaining({ name: 'recu.pdf' }) as unknown }),
    ),
  )
})

test('ignores a drop without file, and stops highlighting when the file leaves', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  dropZone().dispatchEvent(dragEvent('dragover'))
  await vi.waitFor(() => expect(dropZone()).toHaveClass('border-primary'))
  dropZone().dispatchEvent(dragEvent('dragleave'))
  await vi.waitFor(() => expect(dropZone()).not.toHaveClass('border-primary'))
  const empty = dragEvent('drop')
  dropZone().dispatchEvent(empty)
  expect(empty.defaultPrevented).toBe(true)
  await expect.element(page.getByRole('status')).toHaveTextContent('')
})

test('opens the camera, whose photo is read like a chosen file', async () => {
  await render(ReceiptForm, { props: { onsave: vi.fn() } })
  const camera = document.querySelector<HTMLInputElement>('input[capture="environment"]')
  expect(camera?.accept).toBe('image/*')
  const click = vi.spyOn(camera!, 'click').mockImplementation(() => undefined)
  // Hidden where the pointer is fine (this desktop browser): clicked through the DOM.
  const button = [...document.querySelectorAll('button')].find(
    (element) => element.textContent.trim() === 'Prendre une photo',
  )
  button?.click()
  expect(click).toHaveBeenCalledOnce()
  const dataTransfer = new DataTransfer()
  dataTransfer.items.add(await pdf(notAReceiptUrl))
  camera!.files = dataTransfer.files
  camera?.dispatchEvent(new Event('change', { bubbles: true }))
  await expect
    .element(page.getByRole('status'), { timeout: 30_000 })
    .toHaveTextContent("Je n'ai rien trouvé à lire dans ce fichier : remplis les champs à la main.")
})

test('starts from what was read on a draft, and keeps its file', async () => {
  const onsave = vi.fn(() => Promise.resolve())
  const draft = {
    id: 'd1',
    fields: {
      organization: 'Les Paniers Solidaires',
      amountCents: 12_000,
      date: '2025-11-05',
      kind: 'personsInNeed' as const,
      number: 'PS-1',
    },
    file: { name: 'paniers.pdf', type: 'application/pdf', bytes: new ArrayBuffer(4) },
    createdAt: '2026-12-18T10:00:00Z',
  }
  await render(ReceiptForm, { props: { draft, onsave } })
  await expect
    .element(page.getByText('Fichier actuel : paniers.pdf. Choisis-en un autre pour le remplacer.'))
    .toBeVisible()
  await submit()
  await vi.waitFor(() => expect(onsave).toHaveBeenCalledOnce())
  const [[receipt]] = onsave.mock.calls as unknown as [[Receipt]]
  expect(receipt).toMatchObject({
    organization: 'Les Paniers Solidaires',
    amountCents: 12_000,
    date: '2025-11-05',
    kind: 'personsInNeed',
    number: 'PS-1',
    file: { name: 'paniers.pdf' },
  })
  expect(receipt.id).not.toBe('d1')
})
