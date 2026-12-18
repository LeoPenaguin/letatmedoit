<script lang="ts">
  import { formatEuros } from '#lib/format.ts'
  import type { OwedSummary } from '#lib/receipts/owed.ts'
  import type { TaxYearStatus } from '#lib/tax/status.ts'

  // The top of the home screen, as the stub of a tax form: what each open year takes off the tax, and the total.
  let { summary }: { summary: OwedSummary } = $props()

  const TO_DO: Partial<Record<TaxYearStatus, string>> = {
    ongoing: 'Déclarer',
    toDeclare: 'Déclarer',
    claimable: 'Réclamer',
  }
  // Each figure of the total in its own box, as on a Cerfa; the comma, spaces and euro sign stand outside.
  const characters = $derived(
    Array.from(formatEuros(summary.totalCents), (character) => character).map((character, index) => ({
      character,
      index,
      figure: /\d/u.test(character),
    })),
  )
  const urgentText = $derived(
    summary.urgent &&
      `${summary.urgent.status === 'claimable' ? 'Réclamer' : 'Déclarer'} ${String(summary.urgent.taxYear)} : ${summary.urgent.countdown.charAt(0).toLowerCase()}${summary.urgent.countdown.slice(1)}`,
  )
</script>

<section aria-labelledby="owed-title" class="border-2 border-foreground bg-card">
  <p
    class="flex justify-between bg-foreground px-3 py-2 font-mono text-xs font-extrabold tracking-wider text-background uppercase"
  >
    <span>Cadre 0</span><span>Récapitulatif</span>
  </p>
  <div class="grid gap-1.5 px-3 pt-3.5 pb-3">
    <h1 id="owed-title" class="text-5xl text-foreground" style:text-shadow="none">L'État te doit</h1>
    <p class="text-sm text-muted-foreground">
      Ce que tes dons retirent de tes impôts, pour les années encore ouvertes.
    </p>
  </div>
  <table class="w-full border-collapse font-mono text-xs">
    <thead>
      <tr class="text-[0.65rem] tracking-wider text-muted-foreground uppercase">
        <th scope="col" class="border-y-2 border-b border-foreground px-3 py-1.5 text-left">Année</th>
        <th scope="col" class="border-y-2 border-b border-foreground px-1 py-1.5 text-left">À faire</th>
        <th scope="col" class="border-y-2 border-b border-foreground px-1 py-1.5 text-left">Case</th>
        <th scope="col" class="border-y-2 border-b border-foreground px-3 py-1.5 text-right">Réduction</th>
      </tr>
    </thead>
    <tbody>
      {#each summary.years as year (year.taxYear)}
        {@const toDo = TO_DO[year.status]}
        <tr class={['border-b border-dashed border-foreground', !toDo && 'text-muted-foreground']}>
          <th scope="row" class={['px-3 py-2.5 text-left', toDo ? 'font-extrabold' : 'font-normal']}>
            {String(year.taxYear)}
          </th>
          {#if toDo}
            <td class="px-1 py-2.5">
              <span
                class={[
                  'border-2 border-foreground px-1 font-extrabold uppercase',
                  year.status === 'claimable' && 'bg-accent text-accent-foreground',
                ]}
              >
                {toDo}
              </span>
            </td>
            <td class="px-1 py-2.5">
              <span class="flex flex-wrap gap-1">
                {#each year.boxes as box (box)}
                  <span class="bg-primary px-1 py-0.5 font-extrabold text-primary-foreground">{box}</span>
                {/each}
              </span>
            </td>
            <td class="px-3 py-2.5 text-right font-extrabold">{formatEuros(year.reductionCents)}</td>
          {:else}
            <td colspan="2" class="px-1 py-2.5 uppercase"><span aria-hidden="true">[X]&nbsp;</span>Déclaré</td>
            <td class="px-3 py-2.5 text-right line-through">{formatEuros(year.reductionCents)}</td>
          {/if}
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="flex items-center justify-between gap-3 px-3 py-3.5">
    <span class="font-mono text-xs font-extrabold uppercase">Total</span>
    <span class="sr-only">{formatEuros(summary.totalCents)}</span>
    <span aria-hidden="true" class="flex gap-0.5 font-display text-3xl text-primary">
      {#each characters as { character, index, figure } (index)}
        <span
          class={[
            'grid h-11 place-items-center',
            figure ? 'w-7.5 border-2 border-foreground bg-background' : 'min-w-2 text-foreground',
          ]}
        >
          {character}
        </span>
      {/each}
    </span>
  </p>
  {#if urgentText}
    <p
      class="border-t-2 border-foreground bg-accent px-3 py-2.5 font-mono text-xs font-extrabold text-accent-foreground"
    >
      {urgentText}
    </p>
  {/if}
</section>
<p class="mt-2 text-xs text-muted-foreground">
  Une réduction d'impôt : elle baisse ce que tu paies, elle ne te rembourse rien si tu ne paies pas d'impôt.
</p>
