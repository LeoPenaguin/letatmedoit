import { SvelteMap } from 'svelte/reactivity'
import { loadDonations } from '#lib/receipts/load.ts'

type Donations = Awaited<ReturnType<typeof loadDonations>>

// Replaced as a whole by each reading, never changed in place.
const NONE = new SvelteMap<never, never>()

// The donations, shared by the menu, the list and the screens. A screen that changes them calls refresh.
export const donations: Donations & { loaded: boolean; failure: string } = $state({
  loaded: false,
  failure: '',
  years: [],
  drafts: [],
  declarations: NONE,
  originals: NONE,
  unreadable: 0,
})

export async function refresh() {
  try {
    Object.assign(donations, { failure: '', ...(await loadDonations()) })
  } catch (error) {
    donations.failure = `Vos reçus n'ont pas pu être lus : ${String(error)}`
  } finally {
    donations.loaded = true
  }
}
