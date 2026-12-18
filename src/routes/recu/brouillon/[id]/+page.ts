import { error } from '@sveltejs/kit'
import { getDraft } from '#lib/receipts/store.ts'
import type { PageLoad } from './$types'

export const load: PageLoad = async ({ params }) => {
  const draft = await getDraft(params.id)
  if (!draft) error(404, "Ce brouillon n'existe pas, ou il est déjà devenu un reçu.")
  return { draft }
}
