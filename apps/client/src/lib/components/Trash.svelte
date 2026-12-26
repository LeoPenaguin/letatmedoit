<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Item from '@letatmedoit/ui/components/ui/item/index.ts'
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

<section class="flex flex-col gap-3" aria-labelledby="trash">
  <h2 id="trash" class="text-[21px] font-semibold">Corbeille</h2>
  {#if thrown.length === 0}
    <p>La corbeille est vide.</p>
  {:else}
    <p>Ces reçus ne sont plus comptés. Leurs fichiers sont gardés.</p>
    <Item.Group>
      {#each thrown as receipt (receipt.id)}
        <Item.Root variant="outline" role="listitem">
          <Item.Content>
            <Item.Title>{nameOf(receipt)}</Item.Title>
          </Item.Content>
          <Item.Actions>
            <Button
              variant="outline"
              aria-label={`Récupérer le reçu ${nameOf(receipt)}`}
              onclick={() => recover(receipt.id)}
            >
              Récupérer
            </Button>
          </Item.Actions>
        </Item.Root>
      {/each}
    </Item.Group>
  {/if}
</section>
