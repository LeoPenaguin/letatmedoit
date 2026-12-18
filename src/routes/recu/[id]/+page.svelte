<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import ReceiptForm from '#lib/components/ReceiptForm.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { deleteReceipt, saveReceipt, type Receipt } from '#lib/receipts/store.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  async function save(receipt: Receipt) {
    await saveReceipt(receipt)
    await goto(resolve('/'))
  }

  async function remove() {
    if (!confirm('Supprimer ce reçu ? Il disparaîtra de cet appareil.')) return
    await deleteReceipt(data.receipt.id)
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Modifie ton reçu · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Modifie ton reçu</h1>
<!-- Keyed: going from one receipt to another starts a fresh form. -->
{#key data.receipt.id}
  <ReceiptForm receipt={data.receipt} onsave={save} />
{/key}
<Button variant="destructive" size="lg" class="mt-8 w-full" onclick={() => void remove()}>Supprimer ce reçu</Button>
