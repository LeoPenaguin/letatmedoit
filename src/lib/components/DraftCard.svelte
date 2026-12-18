<script lang="ts">
  import { resolve } from '$app/paths'
  import { formatDate, formatEuros } from '#lib/format.ts'
  import type { Draft } from '#lib/receipts/store.ts'

  // A file dropped and read, still to check: what was read, what is missing. The whole card opens the draft.
  let { draft }: { draft: Draft } = $props()
  const { organization, amountCents, date } = $derived(draft.fields)
</script>

<article
  class="relative grid gap-2 border-2 border-dashed border-foreground bg-card p-3 focus-within:shadow-pop hover:shadow-pop"
>
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <h3 class="text-sm wrap-break-word">
        <a href={resolve('/recu/brouillon/[id]', { id: draft.id })} class="after:absolute after:inset-0">
          {organization ?? 'Organisme à compléter'}
        </a>
      </h3>
      <p class="mt-1 font-mono text-xs wrap-break-word text-muted-foreground">{draft.file.name}</p>
    </div>
    <p class="font-display text-3xl/none whitespace-nowrap">
      {amountCents === undefined ? '? €' : formatEuros(amountCents)}
    </p>
  </div>
  <p class="flex flex-wrap items-center gap-1.5 font-mono text-xs font-extrabold uppercase">
    <span class="border-2 border-foreground bg-accent px-1.5 text-accent-foreground">À vérifier</span>
    <span class="text-muted-foreground">{date ? `Don du ${formatDate(date)}` : 'Date à compléter'}</span>
  </p>
</article>
