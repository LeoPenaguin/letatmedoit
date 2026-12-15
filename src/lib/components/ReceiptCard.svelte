<script lang="ts">
  import { resolve } from '$app/paths'
  import { formatDate, formatEuros } from '#lib/format.ts'
  import type { RecapReceipt } from '#lib/receipts/recap.ts'

  // One receipt, one card: what was given, to whom, when, and the box it goes in. The whole card opens the receipt.
  let { receipt, label, done }: { receipt: RecapReceipt; label: string; done: boolean } = $props()
</script>

<article
  class={[
    'relative grid gap-3 border-2 border-foreground p-3 focus-within:shadow-pop hover:shadow-pop',
    done ? 'bg-transparent' : 'bg-card',
  ]}
>
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <h3 class="text-sm wrap-break-word">
        <a href={resolve('/recu/[id]', { id: receipt.id })} class="after:absolute after:inset-0">
          {receipt.organization}
        </a>
      </h3>
      <p class="mt-1 font-mono text-xs text-muted-foreground uppercase">{`Don du ${formatDate(receipt.date)}`}</p>
    </div>
    <p class={['font-display text-3xl/none whitespace-nowrap', done ? 'text-foreground' : 'text-primary']}>
      {formatEuros(receipt.amountCents)}
    </p>
  </div>
  <p class="flex flex-wrap items-center gap-1.5 font-mono text-xs font-extrabold uppercase">
    <span class={done ? 'text-muted-foreground' : 'border-2 border-foreground bg-accent px-1.5 text-accent-foreground'}>
      {label}
    </span>
    {#if receipt.box && !done}
      <span class="bg-primary px-1.5 py-0.5 text-primary-foreground">{receipt.box}</span>
    {/if}
  </p>
</article>
