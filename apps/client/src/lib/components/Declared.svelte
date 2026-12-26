<script lang="ts">
  import { formatEuros } from '@letatmedoit/core/format/format.ts'
  import { type Declaration, declarationGap } from '@letatmedoit/core/tax/declaration.ts'
  import type { YearSummary } from '@letatmedoit/core/tax/years.ts'

  // What the person declared, and what changed since.
  let { declaration, year }: { declaration: Declaration; year: YearSummary } = $props()

  const gap = $derived(declarationGap(declaration, year))
</script>

{#if gap.length > 0}
  <div role="note" class="bg-attention-back text-attention flex flex-col gap-2 rounded-lg px-4.5 py-3.5">
    <p class="font-semibold">Le calcul a changé depuis votre déclaration.</p>
    <ul>
      {#each gap as { box, declaredCents, nowCents } (box)}
        <li>
          {`Case ${box} : vous avez déclaré ${formatEuros(declaredCents)}, le bon montant est ${formatEuros(nowCents)}.`}
        </li>
      {/each}
    </ul>
    <p>Pour corriger, choisissez « Finalement, pas encore déclaré » : les étapes reviennent.</p>
  </div>
{/if}
{#if declaration.boxes.length > 0}
  <section aria-labelledby="declared">
    <h2 id="declared" class="mb-2.5 font-semibold">Ce que vous avez déclaré</h2>
    <dl>
      {#each declaration.boxes as { box, amountCents } (box)}
        <div class="border-border flex justify-between gap-4 border-t py-2.5">
          <dt class="text-muted-foreground">{`Case ${box}`}</dt>
          <dd class="tabular-nums">{formatEuros(amountCents)}</dd>
        </div>
      {/each}
    </dl>
  </section>
{/if}
