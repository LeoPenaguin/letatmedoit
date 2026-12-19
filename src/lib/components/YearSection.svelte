<script lang="ts">
  import { resolve } from '$app/paths'
  import type { Component } from 'svelte'
  import Archive from '@lucide/svelte/icons/archive'
  import CircleCheck from '@lucide/svelte/icons/circle-check'
  import Clock from '@lucide/svelte/icons/clock'
  import FileCard from '#lib/components/FileCard.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { formatDate, formatEuros } from '#lib/format.ts'
  import type { YearRecap } from '#lib/receipts/recap.ts'
  import type { TaxYearStatus } from '#lib/tax/status.ts'

  // A year of donations: what it takes off the tax and what to do with it, then one sheet per receipt.
  let { recap, ondeclared, onundeclared }: { recap: YearRecap; ondeclared: () => void; onundeclared: () => void } =
    $props()
  const toDo = $derived(recap.status === 'toDeclare' || recap.status === 'claimable')
  const done = $derived(recap.status === 'declared' || recap.status === 'tooLate')

  // The status is never told by colour alone: an icon and the message say it.
  const ICONS: Record<TaxYearStatus, Component> = {
    ongoing: Clock,
    toDeclare: Clock,
    claimable: Clock,
    declared: CircleCheck,
    tooLate: Archive,
  }
  const Icon = $derived(ICONS[recap.status])
  const id = $derived(`year-${String(recap.taxYear)}`)
</script>

<section aria-labelledby={id} class="grid gap-3">
  <div class="grid gap-1.5">
    <div class="flex items-end justify-between gap-4 border-b-4 border-foreground pb-2">
      <h2 {id} class="origin-bottom-left -rotate-1 font-display text-4xl/none font-normal tracking-normal">
        Dons <span class={['rounded-hand px-2', done ? 'bg-muted' : 'bg-accent text-accent-foreground']}>
          {String(recap.taxYear)}
        </span>
      </h2>
      {#if recap.result}
        <p class={['text-right', done && 'text-muted-foreground']}>
          <span class="block font-display text-3xl/none">{formatEuros(recap.result.reductionCents)}</span>
          <span class="font-mono text-xs font-bold uppercase">de réduction</span>
        </p>
      {/if}
    </div>
    <p class="flex gap-2 text-sm">
      <Icon aria-hidden="true" class="mt-0.5 size-4 shrink-0" />
      <span>
        <span>{recap.message}</span>
        {#if recap.countdown}
          <mark class="bg-accent px-1 font-bold text-accent-foreground">{recap.countdown}</mark>
        {/if}
      </span>
    </p>
    {#if recap.result && !done}
      {@const boxes = recap.result.boxes.map(({ box }) => box)}
      <p class="font-mono text-sm">{`${boxes.length > 1 ? 'Cases' : 'Case'} ${boxes.join(', ')}`}</p>
    {/if}
  </div>
  <!-- Each sheet a little askew, like stuck on a board: a quiet echo of the tags of the home header. -->
  <ul
    class="grid grid-cols-2 gap-4 sm:grid-cols-3 [&>li:nth-child(3n)]:rotate-[-0.4deg] [&>li:nth-child(3n+1)]:-rotate-1 [&>li:nth-child(3n+2)]:rotate-[0.7deg]"
  >
    {#each recap.receipts as receipt (receipt.id)}
      <li>
        <FileCard
          href={resolve('/recu/[id]', { id: receipt.id })}
          title={receipt.organization}
          detail={`Don du ${formatDate(receipt.date)}`}
          aside={formatEuros(receipt.amountCents)}
          muted={done}
        />
      </li>
    {/each}
  </ul>
  {#if toDo}
    <div class="grid gap-2 sm:grid-cols-2">
      <Button href={resolve('/annee/[taxYear]', { taxYear: String(recap.taxYear) })}>Comment faire, pas à pas</Button>
      <Button variant="outline" onclick={ondeclared}>J'ai déclaré ces dons</Button>
    </div>
  {:else if recap.status === 'declared'}
    <Button variant="link" size="sm" class="justify-self-start px-0" onclick={onundeclared}>
      Finalement, pas encore déclaré
    </Button>
  {/if}
</section>
