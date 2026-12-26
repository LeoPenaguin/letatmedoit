<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import type { Receipt } from '@letatmedoit/core/receipts/receipt.ts'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import ReceiptFile from '#lib/components/ReceiptFile.svelte'
  import ReceiptForm from '#lib/components/ReceiptForm.svelte'
  import { refresh } from '#lib/donations.svelte.ts'
  import { receiptStore } from '#lib/storage/index.ts'

  const id = $derived(page.params.id ?? '')
  const back = $derived(resolve('/donations/[id]', { id }))

  const find = async (wanted: string) => (await receiptStore.list('receipts')).receipts.find((one) => one.id === wanted)

  async function save({ id: receiptId, ...fields }: Receipt) {
    const stored = await find(receiptId)
    if (!stored) throw new Error("il n'est plus dans la liste")
    await receiptStore.save('receipts', { ...stored, fields })
    await refresh()
    await goto(back)
  }
</script>

<svelte:head>
  <title>Modifier le don</title>
</svelte:head>

{#await find(id) then stored}
  {#if stored}
    <header data-tauri-drag-region class="flex h-13 shrink-0 items-center px-7 max-sm:px-4">
      <h1 class="text-[15px] font-semibold">Modifier le don</h1>
    </header>
    <div class="@container px-7 pt-2 pb-6 max-sm:px-4">
      <div class="grid items-start gap-7 @xl:grid-cols-2">
        <div class="@container min-w-0">
          <ReceiptForm {stored} kept onsave={save}>
            {#snippet actions()}
              <Button size="control" type="submit">Enregistrer</Button>
              <Button size="control" variant="outline" href={back}>Annuler</Button>
            {/snippet}
          </ReceiptForm>
        </div>
        <div class="min-w-0"><ReceiptFile {id} shelf="receipts" /></div>
      </div>
    </div>
  {:else}
    <div class="px-7 pt-13 max-sm:px-4"><h1 class="text-[21px] font-semibold">Don introuvable</h1></div>
  {/if}
{:catch error}
  <p role="alert" class="text-destructive px-7 pt-13 max-sm:px-4">
    {`Le don n'a pas pu être ouvert : ${String(error)}`}
  </p>
{/await}
