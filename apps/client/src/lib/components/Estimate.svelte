<script lang="ts">
  import { formatEuros } from '@letatmedoit/core/format/format.ts'
  import type { estimateOf } from '#lib/receipts/overview.ts'

  // What the donation gives back, as the form is filled.
  let { estimate }: { estimate: ReturnType<typeof estimateOf> } = $props()
</script>

<div class="border-border flex flex-col gap-2 border-t pt-4" aria-live="polite">
  {#if estimate.backCents !== undefined}
    <p class="flex flex-wrap items-baseline justify-between gap-x-3">
      <span class="text-muted-foreground">Vous récupérerez</span>
      <span class="text-[25px] leading-tight font-semibold tabular-nums">{formatEuros(estimate.backCents)}</span>
    </p>
    <div aria-hidden="true" class="flex h-2 gap-0.75">
      <span class="bg-primary rounded-l-sm rounded-r-xs" style:flex={`${String(estimate.percent)} 1 0`}></span>
      <span class="bg-rest rounded-l-xs rounded-r-sm" style:flex={`${String(100 - estimate.percent)} 1 0`}></span>
    </div>
  {/if}
  <p class="text-muted-foreground text-xs">{estimate.text}</p>
</div>
