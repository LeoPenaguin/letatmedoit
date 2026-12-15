<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import ReceiptForm from '#lib/components/ReceiptForm.svelte'
  import { formatDate, formatEuros } from '#lib/format.ts'
  import { findDuplicate } from '#lib/receipts/duplicates.ts'
  import { listReceipts, saveReceipt, type Receipt } from '#lib/receipts/store.ts'

  const duplicateQuestion = (duplicate: Receipt) =>
    `Tu as déjà enregistré ce reçu : ${duplicate.organization}, ${formatEuros(duplicate.amountCents)}, ${formatDate(duplicate.date)}. L'ajouter quand même ?`

  async function save(receipt: Receipt) {
    const duplicate = findDuplicate(receipt, await listReceipts())
    if (duplicate && !confirm(duplicateQuestion(duplicate))) return
    await saveReceipt(receipt)
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Ajoute un reçu · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Ajoute un reçu</h1>
<ReceiptForm onsave={save} />
