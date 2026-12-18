<script lang="ts">
  import { resolve } from '$app/paths'
  import ReceiptCard from '#lib/components/ReceiptCard.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import type { YearRecap } from '#lib/receipts/recap.ts'
  import type { TaxYearStatus } from '#lib/tax/status.ts'

  // A year of donations: a line that says what to do with it, then one card per receipt (no totals: one donation,
  // one receipt, one card).
  let { recap, ondeclared, onundeclared }: { recap: YearRecap; ondeclared: () => void; onundeclared: () => void } =
    $props()
  // How to declare and the "declared" button only while there is something to do.
  const toDo = $derived(recap.status === 'toDeclare' || recap.status === 'claimable')

  const RECEIPT_LABELS: Record<TaxYearStatus, string> = {
    ongoing: 'À déclarer',
    toDeclare: 'À déclarer',
    declared: '[X] Déclaré',
    claimable: 'À réclamer',
    tooLate: 'Archivé',
  }
  const done = $derived(recap.status === 'declared' || recap.status === 'tooLate')
</script>

<section aria-labelledby={`year-${String(recap.taxYear)}`} class="grid gap-3">
  <div class="grid gap-1.5 border-b-2 border-foreground pb-2">
    <div class="flex items-center justify-between gap-4">
      <h2 id={`year-${String(recap.taxYear)}`} class="text-base">{`Dons ${String(recap.taxYear)}`}</h2>
      {#if toDo}
        <Button
          href={resolve('/annee/[taxYear]', { taxYear: String(recap.taxYear) })}
          variant="link"
          size="xs"
          class="px-0 text-primary"
        >
          Comment faire, pas à pas
        </Button>
      {/if}
    </div>
    <p class="font-mono text-xs text-muted-foreground">{recap.message}</p>
    {#if recap.countdown}
      <p
        class="justify-self-start border-2 border-foreground bg-accent px-1.5 font-mono text-xs font-extrabold text-accent-foreground uppercase"
      >
        {recap.countdown}
      </p>
    {/if}
  </div>
  <ul class="grid gap-3">
    {#each recap.receipts as receipt (receipt.id)}
      <li><ReceiptCard {receipt} label={RECEIPT_LABELS[recap.status]} {done} /></li>
    {/each}
  </ul>
  {#if toDo}
    <Button variant="outline" onclick={ondeclared}>J'ai déclaré ces dons</Button>
  {:else if recap.status === 'declared'}
    <Button variant="ghost" size="sm" class="justify-self-start px-0" onclick={onundeclared}>
      Finalement, pas encore déclaré
    </Button>
  {/if}
</section>
