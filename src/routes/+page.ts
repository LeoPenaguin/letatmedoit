import { signedInEmail } from '#lib/account/signedIn.ts'
import { listDeclaredYears, listReceipts } from '#lib/receipts/store.ts'
import type { PageLoad } from './$types'

export const load: PageLoad = async () => ({
  receipts: await listReceipts(),
  declaredYears: await listDeclaredYears(),
  email: await signedInEmail(),
})
