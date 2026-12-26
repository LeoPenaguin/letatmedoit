<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { formatDay, formatEuros, today } from '@letatmedoit/core/format/format.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { donations } from '#lib/donations.svelte.ts'
  import { ADD } from '#lib/navigation.ts'
  import { pickFiles } from '#lib/reading.svelte.ts'
  import { donationsOf, initialsOf, yearState } from '#lib/receipts/overview.ts'
  import DropZone from './DropZone.svelte'

  // The title of the screen when the list is the screen, a part of it otherwise.
  let { isScreen, class: className = '' }: { isScreen: boolean; class?: string } = $props()

  const backText = ({ status }: YearSummary, backCents: number | undefined) => {
    if (status === 'tooLate') return 'délai dépassé'
    return backCents === undefined ? 'pas encore calculé' : `vous récupérez ${formatEuros(backCents)}`
  }
</script>

<section aria-labelledby="donations" class={['border-border flex min-h-0 flex-col', className]}>
  <header data-tauri-drag-region class="flex h-13 shrink-0 items-center gap-2 pr-2.5 pl-4.5">
    <svelte:element this={isScreen ? 'h1' : 'h2'} id="donations" class="flex-1 text-[15px] font-semibold">
      Tous les dons
    </svelte:element>
    <Button variant="ghost" size="icon-sm" onclick={pickFiles} aria-label={ADD.label} title={ADD.label}>
      <Icon name="add-circle-bold" class="text-primary size-5.25" />
    </Button>
  </header>
  <div class="flex flex-col px-3 pb-1.5"><DropZone /></div>
  <div class="min-h-0 flex-1 overflow-y-auto pb-3 max-sm:overflow-visible">
    {#if donations.loaded && donations.years.length === 0}
      <p class="text-muted-foreground px-4.5 py-2">Aucun don pour l'instant.</p>
    {/if}
    {#each donations.years as year (year.taxYear)}
      {@const state = yearState(year, today())}
      {@const { donations: gifts, otherTotalCents } = donationsOf(year)}
      <section aria-labelledby={`year-${String(year.taxYear)}`}>
        <div class="flex flex-wrap justify-between gap-x-2 px-4.5 pt-2 pb-1 text-xs">
          <svelte:element this={isScreen ? 'h2' : 'h3'} id={`year-${String(year.taxYear)}`} class="font-semibold">
            {year.taxYear}
          </svelte:element>
          <a
            href={resolve('/declare/[year]', { year: String(year.taxYear) })}
            aria-label={`Dons ${String(year.taxYear)} : ${state.text}`}
            class={['hover:underline', state.urgent ? 'text-attention' : 'text-muted-foreground']}
          >
            {state.text}
          </a>
        </div>
        {#if otherTotalCents !== undefined && year.status !== 'tooLate'}
          <p class="text-muted-foreground px-4.5 pb-1 text-xs">
            {`${formatEuros(otherTotalCents)} pour l'année : l'arrondi et les plafonds comptent sur le total.`}
          </p>
        {/if}
        <ul>
          {#each gifts as { receipt, backCents } (receipt.id)}
            {@const chosen = page.params.id === receipt.id}
            <li>
              <a
                href={resolve('/donations/[id]', { id: receipt.id })}
                aria-current={chosen ? 'page' : undefined}
                class={[
                  'mx-2 flex min-h-12 items-center gap-2.75 rounded-md px-2.5 py-1 leading-[1.3] tabular-nums',
                  chosen ? 'bg-chosen' : 'hover:bg-muted/50',
                ]}
              >
                <span
                  aria-hidden="true"
                  class="bg-secondary text-secondary-foreground flex size-7.5 shrink-0 items-center justify-center rounded-md text-[12px] font-semibold"
                >
                  {initialsOf(receipt)}
                </span>
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="flex justify-between gap-2 font-medium">
                    <span class="truncate" title={receipt.organization}>{receipt.organization}</span>
                    <span class="shrink-0">{formatEuros(receipt.amountCents)}</span>
                  </span>
                  <span class="text-muted-foreground flex flex-wrap justify-between gap-x-2 text-xs">
                    <span>{formatDay(receipt.date)}</span>
                    <span>{backText(year, backCents)}</span>
                  </span>
                </span>
              </a>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
</section>
