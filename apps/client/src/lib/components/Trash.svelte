<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { toast } from 'svelte-sonner'
  import { refresh } from '#lib/donations.svelte.ts'
  import { describe } from '#lib/receipts/describe.ts'
  import { receiptStore } from '#lib/storage/index.ts'
  import type { StoredReceipt } from '#lib/storage/receiptStore.ts'

  const nameOf = (receipt: StoredReceipt) => describe(receipt) || 'Reçu sans nom'

  let thrown: StoredReceipt[] = $state([])

  function load() {
    receiptStore
      .list('trash')
      .then(({ receipts }) => (thrown = receipts))
      .catch((error: unknown) => toast(`La corbeille n'a pas pu être lue : ${String(error)}`))
  }
  $effect(load)

  // Back among the drafts, whatever it was: the person checks it before it counts again.
  async function recover(id: string) {
    try {
      await receiptStore.move(id, 'trash', 'drafts')
      load()
      await refresh()
      toast('Reçu récupéré. Il est dans « À vérifier ».')
    } catch (error) {
      toast(`Le reçu n'a pas pu être récupéré : ${String(error)}`)
    }
  }
</script>

{#if thrown.length === 0}
  <p class="text-muted-foreground">La corbeille est vide.</p>
{:else}
  <ul class="flex flex-col">
    {#each thrown as receipt (receipt.id)}
      <li class="border-border flex items-center justify-between gap-3 border-b py-2 first:pt-0">
        <span class="min-w-0 break-words">{nameOf(receipt)}</span>
        <Button
          size="row"
          variant="outline"
          class="shrink-0"
          aria-label={`Récupérer le reçu ${nameOf(receipt)}`}
          onclick={() => recover(receipt.id)}
        >
          Récupérer
        </Button>
      </li>
    {/each}
  </ul>
{/if}
