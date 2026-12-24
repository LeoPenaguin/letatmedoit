<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Card from '@letatmedoit/ui/components/ui/card/index.ts'
  import { formatEuros } from '@letatmedoit/core/format/format.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { resolve } from '$app/paths'
  import { loadDonations } from '#lib/receipts/load.ts'
  import { yearText } from '#lib/receipts/yearText.ts'

  let years: YearSummary[] = $state([])
  let loaded = $state(false)
  let failure = $state('')

  $effect(() => {
    loadDonations()
      .then((donations) => {
        years = donations.years
      })
      .catch((error: unknown) => {
        failure = `Tes reçus n'ont pas pu être lus : ${String(error)}`
      })
      .finally(() => {
        loaded = true
      })
  })
</script>

<svelte:head>
  <title>Déclarer</title>
</svelte:head>

<div class="flex flex-col gap-6">
  <h1 class="text-[32px] font-semibold">Déclarer</h1>
  {#if failure}
    <p class="text-destructive" role="alert">{failure}</p>
  {:else if loaded && years.length === 0}
    <p>Pas encore de don enregistré. <a class="underline" href={resolve('/add')}>Ajoute un reçu</a></p>
  {/if}
  {#each years as year (year.taxYear)}
    <Card.Root>
      <Card.Header>
        <Card.Title><h2 class="text-[21px] font-semibold">{`Dons ${String(year.taxYear)}`}</h2></Card.Title>
        <Card.Description>{yearText(year).long}</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-col gap-4">
        {#if year.result}
          <p>{`Ton impôt baisse de ${formatEuros(year.result.reductionCents)}.`}</p>
        {/if}
        <div>
          <Button size="lg" href={resolve('/declare/[year]', { year: String(year.taxYear) })}>Voir les étapes</Button>
        </div>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
