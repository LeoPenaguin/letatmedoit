import { error } from '@sveltejs/kit'
import { getReceipt } from '#lib/receipts/store.ts'
import type { PageLoad } from './$types'

export const load: PageLoad = async ({ params }) => {
  const receipt = await getReceipt(params.id)
  if (!receipt) error(404, "Ce reçu n'existe pas ou a été supprimé.")
  return { receipt }
}
