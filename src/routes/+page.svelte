<script lang="ts">
  import { refreshAll } from '$app/navigation'
  import { resolve } from '$app/paths'
  import YearCard from '#lib/components/YearCard.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { today } from '#lib/format.ts'
  import { recapByYear } from '#lib/receipts/recap.ts'
  import { markDeclared } from '#lib/receipts/store.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const recaps = $derived(recapByYear(data.receipts, data.declaredYears, today()))

  async function declare(taxYear: number) {
    await markDeclared(taxYear)
    await refreshAll()
  }
</script>

<svelte:head>
  <title>L'État me doit</title>
</svelte:head>

<h1 class="text-3xl font-bold">L'État me doit</h1>
{#if recaps.length === 0}
  <p class="mt-4">Dépose ton premier reçu de don : on te dit quoi déclarer, et dans quelle case.</p>
{:else}
  <ul class="mt-6 grid gap-4">
    {#each recaps as recap (recap.taxYear)}
      <li><YearCard {recap} ondeclared={() => void declare(recap.taxYear)} /></li>
    {/each}
  </ul>
{/if}
<Button href={resolve('/recu/nouveau')} size="lg" class="mt-6 w-full">Ajouter un reçu</Button>
