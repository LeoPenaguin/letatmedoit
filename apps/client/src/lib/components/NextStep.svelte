<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { today } from '@letatmedoit/core/format/format.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import { resolve } from '$app/paths'
  import { nextStepOf } from '#lib/receipts/overview.ts'
  import RemindButton from './RemindButton.svelte'

  // What is left to do for the year of this donation.
  let { year }: { year: YearSummary } = $props()

  const step = $derived(nextStepOf(year, today()))
</script>

<section aria-labelledby="next" class="flex flex-col items-start gap-2.5">
  <div class="flex gap-2.5">
    <Icon name="calendar-bold-duotone" class="text-primary size-5.25" />
    <div>
      <h2 id="next" class="font-semibold">{step.title}</h2>
      <p class={['text-xs', step.urgent ? 'text-attention' : 'text-muted-foreground']}>{step.when}</p>
    </div>
  </div>
  {#if step.ready}
    <Button variant="outline" size="row" href={resolve('/declare/[year]', { year: String(year.taxYear) })}>
      Voir les étapes
    </Button>
  {:else}
    <RemindButton years={[year]} name={`dons-${String(year.taxYear)}`} label="Me le rappeler" />
  {/if}
</section>
