import { expect, test } from 'vitest'
import generalInterestUrl from '../../test/receipts/cerfa-general-interest.pdf?url'
import notAReceiptUrl from '../../test/receipts/not-a-receipt.pdf?url'
import onlinePlatformUrl from '../../test/receipts/online-platform.pdf?url'
import personsInNeedUrl from '../../test/receipts/cerfa-persons-in-need.pdf?url'
import photoTiltedUrl from '../../test/receipts/photo-tilted.jpg?url'
import scannedUrl from '../../test/receipts/scanned-general-interest.pdf?url'
import screenshotUrl from '../../test/receipts/screenshot-persons-in-need.png?url'
import annualSummaryUrl from '../../test/receipts/annual-summary.pdf?url'
import formFieldsUrl from '../../test/receipts/cerfa-form-fields.pdf?url'
import softwareOverlayUrl from '../../test/receipts/software-overlay.pdf?url'
import { readReceipt } from './readReceipt.ts'

async function fileFrom(url: string, type = 'application/pdf') {
  const response = await fetch(url)
  return new File([await response.arrayBuffer()], 'recu.pdf', { type })
}

test('reads a Cerfa receipt for a general-interest charity', async () => {
  expect(await readReceipt(await fileFrom(generalInterestUrl))).toEqual({
    organization: 'Association Les Amis du Square',
    amountCents: 5000,
    date: '2026-03-12',
    kind: 'generalInterest',
    number: '2026-0042',
  })
})

test('reads a Cerfa receipt for help to persons in need', async () => {
  expect(await readReceipt(await fileFrom(personsInNeedUrl))).toEqual({
    organization: 'Les Paniers Solidaires',
    amountCents: 12_000,
    date: '2025-11-05',
    kind: 'personsInNeed',
    number: 'PS-2025-11873',
  })
})

test('reads the receipt of an online donation platform', async () => {
  expect(await readReceipt(await fileFrom(onlinePlatformUrl))).toEqual({
    organization: 'Chorale du Vieux Port',
    amountCents: 120_000,
    date: '2026-02-02',
    kind: 'generalInterest',
    number: '98765-2026',
  })
})

test('reads a receipt whose values were stamped after the labels, away from them', async () => {
  expect(await readReceipt(await fileFrom(softwareOverlayUrl))).toEqual({
    organization: 'Fondation Les Ateliers du Lien',
    amountCents: 7500,
    date: '2026-09-08',
    kind: 'generalInterest',
    number: 'R-2026/00731',
  })
})

test('reads the values typed in the fields of a PDF form', async () => {
  expect(await readReceipt(await fileFrom(formFieldsUrl))).toEqual({
    organization: 'Banque Alimentaire du Pays Basque',
    amountCents: 25_000,
    date: '2026-06-21',
    kind: 'personsInNeed',
    number: '00158',
  })
})

test('reads a yearly receipt for the year it covers, without labels', async () => {
  expect(await readReceipt(await fileFrom(annualSummaryUrl))).toEqual({
    organization: 'Fondation Lumière du Nord',
    amountCents: 24_000,
    date: '2025-12-31',
    kind: 'generalInterest',
    number: 'R2025-00318',
  })
})

test('finds no field in a PDF that is not a receipt', async () => {
  expect(await readReceipt(await fileFrom(notAReceiptUrl))).toEqual({
    organization: undefined,
    amountCents: undefined,
    date: undefined,
    kind: undefined,
    number: undefined,
  })
})

// Text recognition takes a few seconds per page.
const OCR_TIMEOUT_MS = 60_000

test(
  'reads a scanned PDF by recognizing its text',
  async () => {
    expect(await readReceipt(await fileFrom(scannedUrl))).toEqual({
      organization: 'Association Les Amis du Square',
      amountCents: 5000,
      date: '2026-03-12',
      kind: 'generalInterest',
      number: '2026-0042',
    })
  },
  OCR_TIMEOUT_MS,
)

test(
  'reads a screenshot of a receipt',
  async () => {
    expect(await readReceipt(await fileFrom(screenshotUrl, 'image/png'))).toEqual({
      organization: 'Les Paniers Solidaires',
      amountCents: 12_000,
      date: '2025-11-05',
      kind: 'personsInNeed',
      number: 'PS-2025-11873',
    })
  },
  OCR_TIMEOUT_MS,
)

test(
  'reads a slightly tilted photo of a receipt',
  async () => {
    expect(await readReceipt(await fileFrom(photoTiltedUrl, 'image/jpeg'))).toEqual({
      organization: 'Chorale du Vieux Port',
      amountCents: 120_000,
      date: '2026-02-02',
      // The tilt costs the end of the line citing « l'article 200 »: the kind stays for the person to pick.
      kind: undefined,
      number: '98765-2026',
    })
  },
  OCR_TIMEOUT_MS,
)

test('reads nothing from a file that is neither a PDF nor a picture', async () => {
  expect(await readReceipt(new File(['hello'], 'notes.txt', { type: 'text/plain' }))).toBeUndefined()
})

test('fails on a picture it cannot decode', async () => {
  await expect(readReceipt(new File(['not an image'], 'photo.jpg', { type: 'image/jpeg' }))).rejects.toThrow()
})

test('keeps the bytes of the file it reads', async () => {
  const file = await fileFrom(generalInterestUrl)
  await readReceipt(file)
  expect((await file.arrayBuffer()).byteLength).toBeGreaterThan(0)
})
