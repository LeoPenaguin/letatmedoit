<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import ReceiptForm from '#lib/components/ReceiptForm.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { readSomething } from '#lib/reader/parseReceipt.ts'
  import { addReceipt } from '#lib/receipts/addReceipt.ts'
  import { deleteDraft, type Receipt } from '#lib/receipts/store.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  // The draft becomes a receipt: it is not kept twice.
  async function save(receipt: Receipt) {
    if (!(await addReceipt(receipt))) return
    await deleteDraft(data.draft.id)
    await goto(resolve('/'))
  }

  async function discard() {
    if (!confirm('Jeter ce brouillon ? Son fichier disparaîtra de cet appareil.')) return
    await deleteDraft(data.draft.id)
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Vérifie ton reçu · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Vérifie ton reçu</h1>
<p class="mt-4 font-medium">
  {readSomething(data.draft.fields)
    ? `J'ai prérempli ce que j'ai lu sur ${data.draft.file.name} : vérifie et complète avant d'enregistrer.`
    : `Je n'ai rien pu lire sur ${data.draft.file.name} : remplis les champs à la main.`}
</p>
<!-- Keyed: going from one draft to another starts a fresh form. -->
{#key data.draft.id}
  <ReceiptForm draft={data.draft} onsave={save} />
{/key}
<Button variant="destructive" size="lg" class="mt-8 w-full" onclick={() => void discard()}>Jeter ce brouillon</Button>
