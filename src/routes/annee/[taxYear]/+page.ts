import { error } from '@sveltejs/kit'
import { today } from '#lib/format.ts'
import { recapByYear } from '#lib/receipts/recap.ts'
import { listDeclaredYears, listReceipts } from '#lib/receipts/store.ts'
import type { PageLoad } from './$types'

export const load: PageLoad = async ({ params }) => {
  const recaps = recapByYear(await listReceipts(), await listDeclaredYears(), today())
  const recap = recaps.find(({ taxYear }) => String(taxYear) === params.taxYear)
  if (!recap?.result || (recap.status !== 'toDeclare' && recap.status !== 'claimable')) {
    error(404, 'Rien à déclarer pour cette année.')
  }
  return { recap, result: recap.result }
}
