import { signedInEmail } from '#lib/account/signedIn.ts'
import { listDeclaredYears, listDrafts, listReceipts } from '#lib/receipts/store.ts'
import type { PageLoad } from './$types'

export const load: PageLoad = async () => ({
  receipts: await listReceipts(),
  drafts: await listDrafts(),
  declaredYears: await listDeclaredYears(),
  email: await signedInEmail(),
})
