import { toast } from 'svelte-sonner'
import { refresh } from '#lib/donations.svelte.ts'
import { receiptStore } from '#lib/storage/index.ts'
import type { Shelf } from '#lib/storage/receiptStore.ts'

// To the trash, with its file, and a way back right away.
export async function throwAway(id: string, from: Exclude<Shelf, 'trash'>) {
  await receiptStore.move(id, from, 'trash')
  await refresh()
  const recover = async () => {
    await receiptStore.move(id, 'trash', from)
    await refresh()
  }
  toast('Reçu supprimé. Il attend dans la corbeille, dans les réglages.', {
    action: {
      label: 'Récupérer',
      onClick: () => void recover().catch((error: unknown) => toast(`Le reçu n'a pas été récupéré : ${String(error)}`)),
    },
  })
}
