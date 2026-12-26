<script lang="ts">
  import { formatEuros, formatShortEuros } from '@letatmedoit/core/format/format.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { sharesOf } from '#lib/receipts/overview.ts'

  let { years }: { years: YearSummary[] } = $props()

  const shares = $derived(sharesOf(years))
  const most = $derived(Math.max(...shares.map(({ givenCents }) => givenCents)))
</script>

{#if shares.length > 0}
  <section aria-labelledby="by-year">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-x-4">
      <h2 id="by-year" class="font-semibold">Vos dons, année par année</h2>
      <div aria-hidden="true" class="text-muted-foreground flex flex-wrap gap-x-4 text-xs">
        <span class="flex items-center gap-1.5">
          <span class="bg-primary size-2.5 rounded-[3px]"></span>Part de l'État
        </span>
        <span class="flex items-center gap-1.5">
          <span class="bg-rest size-2.5 rounded-[3px]"></span>Reste à votre charge
        </span>
      </div>
    </div>
    <ul>
      {#each shares as { taxYear, stateCents, givenCents } (taxYear)}
        <li>
          <span class="sr-only">
            {`Dons ${String(taxYear)} : l'État prend en charge ${formatEuros(stateCents)} sur ${formatShortEuros(givenCents)}.`}
          </span>
          <div aria-hidden="true" class="flex min-h-9 flex-wrap items-center gap-x-3.5">
            <span class="w-9 font-medium">{taxYear}</span>
            <span class="min-w-24 flex-1">
              <span class="flex h-4 gap-0.5" style:width={`${String((100 * givenCents) / most)}%`}>
                <span class="bg-primary" style:width={`${String((100 * stateCents) / givenCents)}%`}></span>
                <span class="bg-rest flex-1 rounded-r-sm"></span>
              </span>
            </span>
            <span class="min-w-37.5 text-right tabular-nums">
              <span class="font-semibold">{formatEuros(stateCents)}</span>
              <span class="text-muted-foreground">{`sur ${formatShortEuros(givenCents)}`}</span>
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
