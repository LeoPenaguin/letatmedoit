<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import ReceiptForm from '#lib/components/ReceiptForm.svelte'
  import { addReceipt } from '#lib/receipts/addReceipt.ts'
  import type { Receipt } from '#lib/receipts/store.ts'

  async function save(receipt: Receipt) {
    if (await addReceipt(receipt)) await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Ajoute un reçu · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Ajoute un reçu</h1>
<ReceiptForm onsave={save} />
