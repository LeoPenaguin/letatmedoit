<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { formatEuros, today } from '@letatmedoit/core/format/format.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'
  import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'
  import { resolve } from '$app/paths'
  import { todosOf } from '#lib/receipts/overview.ts'

  let { years }: { years: YearSummary[] } = $props()

  const todos = $derived(todosOf(years, today()))
</script>

{#if todos.length > 0}
  <section aria-labelledby="todo">
    <h2 id="todo" class="mb-2 font-semibold">Par où commencer ?</h2>
    <ul>
      {#each todos as { year, title, when, urgent, ready }, index (year.taxYear)}
        {@const href = resolve('/declare/[year]', { year: String(year.taxYear) })}
        <li class="border-border flex flex-wrap items-center gap-x-3 border-t py-2.5">
          <span class="flex min-w-40 flex-1 flex-col">
            <span class="font-medium">{title}</span>
            <span class={['text-xs', urgent ? 'text-attention' : 'text-muted-foreground']}>{when}</span>
          </span>
          {#if year.result}
            <span class="font-semibold tabular-nums">{formatEuros(year.result.reductionCents)}</span>
          {/if}
          {#if index === 0 && ready}
            <Button variant="outline" size="row" {href} aria-label={`Commencer : ${title}`}>Commencer</Button>
          {:else}
            <Button variant="ghost" size="icon-sm" {href} aria-label={title} {title}>
              <ChevronRightIcon class="text-muted-foreground size-4.5" strokeWidth={1.75} />
            </Button>
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
