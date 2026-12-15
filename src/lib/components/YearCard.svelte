<script lang="ts">
  import { resolve } from '$app/paths'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { formatDate, formatEuros } from '#lib/format.ts'
  import type { YearRecap } from '#lib/receipts/recap.ts'

  let { recap, ondeclared }: { recap: YearRecap; ondeclared: () => void } = $props()
  // Boxes to copy and the "declared" button only while there is something to do.
  const toDo = $derived(recap.status === 'toDeclare' || recap.status === 'claimable')
  const receiptCount = $derived(`${String(recap.receipts.length)} reçu${recap.receipts.length > 1 ? 's' : ''}`)
</script>

<article class="rounded-lg border p-4">
  <h2 class="text-xl font-bold">{`Dons ${String(recap.taxYear)}`}</h2>
  <p class="mt-1">{`${formatEuros(recap.totalCents)} donnés`}</p>
  {#if recap.result}
    <p>{`Réduction estimée : ${formatEuros(recap.result.reductionCents)}`}</p>
  {/if}
  <p class="mt-3 font-medium">{recap.message}</p>
  {#if recap.countdown}
    <p class="mt-2 inline-block rounded-full border-2 border-primary px-3 py-0.5 text-sm font-semibold text-primary">
      {recap.countdown}
    </p>
  {/if}
  {#if toDo && recap.result}
    <ul class="mt-3 grid gap-1">
      {#each recap.result.boxes as { box, amountCents } (box)}
        <li>{`Case ${box} : ${formatEuros(amountCents)}`}</li>
      {/each}
    </ul>
  {/if}
  {#if toDo}
    <div class="mt-4 flex flex-wrap gap-2">
      <Button href={resolve('/annee/[taxYear]', { taxYear: String(recap.taxYear) })}>Comment faire, pas à pas</Button>
      <Button variant="outline" onclick={ondeclared}>J'ai déclaré ces dons</Button>
    </div>
  {/if}
  <details class="mt-4">
    <summary class="cursor-pointer">{receiptCount}</summary>
    <ul class="mt-2 grid gap-2">
      {#each recap.receipts as receipt (receipt.id)}
        <li>
          <a class="underline underline-offset-4" href={resolve('/recu/[id]', { id: receipt.id })}>
            {`${receipt.organization} · ${formatEuros(receipt.amountCents)} · ${formatDate(receipt.date)}`}
          </a>
        </li>
      {/each}
    </ul>
  </details>
</article>
