<script lang="ts">
  import Clock from '@lucide/svelte/icons/clock'
  import { formatEuros } from '#lib/format.ts'
  import type { OwedSummary } from '#lib/receipts/owed.ts'

  // The top of the home screen, the good news on a yellow block: what was given, what comes back, the next deadline.
  let { summary }: { summary: OwedSummary } = $props()

  const urgentText = $derived(
    summary.urgent &&
      `${summary.urgent.status === 'claimable' ? 'Réclamer' : 'Déclarer'} ${String(summary.urgent.taxYear)} : ${summary.urgent.countdown.charAt(0).toLowerCase()}${summary.urgent.countdown.slice(1)}`,
  )
</script>

<!-- Right under the causes wall (-mt-6 undoes the header's margin). The yellow runs the whole width of the screen; inside, the same padding as the page's, so the text stays where it
     was, in the middle column. -->
<section
  aria-labelledby="owed-title"
  class="relative left-1/2 -mt-6 w-dvw -translate-x-1/2 overflow-hidden bg-accent py-5 text-accent-foreground"
>
  <div
    class="relative mx-auto grid max-w-xl gap-3 pr-[calc(max(env(safe-area-inset-right),1.5rem)+1.25rem)] pl-[calc(max(env(safe-area-inset-left),1.5rem)+1.25rem)]"
  >
    <!-- The big lines in the tags' font, each a little tilted its own way, like hand-stuck tags. -->
    <h1 id="owed-title" class="text-4xl" style:rotate="-1.5deg">{`Tu as donné ${formatEuros(summary.givenCents)}.`}</h1>
    <p class="font-display text-2xl uppercase" style:rotate="1deg">C'est vraiment génial ! Et tu peux en récupérer</p>
    <!-- Behind the amount, centred on it: a huge 👍, a silhouette in a yellow barely turned to orange (a transparent
         emoji casting a coloured shadow), cut by the top and bottom edges of the block. Its -z-10 puts it
         under every line of the block: nothing between it and the section (a stacking context, translated) may make one. -->
    <p class="relative w-fit font-display text-8xl/none">
      <span
        aria-hidden="true"
        class="absolute top-1/2 left-1/2 -z-10 -translate-1/2 -rotate-12 text-[24rem]/none text-transparent select-none [text-shadow:0_0_0_oklch(from_var(--accent)_calc(l-0.03)_c_calc(h-12))]"
      >
        👍
      </span><span class="inline-block" style:rotate="-2deg">{formatEuros(summary.totalCents)}</span>
    </p>
    <p class="font-display text-2xl uppercase" style:rotate="0.5deg">sur tes impôts.</p>
    <p class="text-sm">
      C'est une réduction d'impôt : elle baisse ce que tu paies, mais ne te rembourse rien si tu ne paies pas d'impôt.
    </p>
    {#if urgentText}
      <p class="flex items-center gap-2 border-t-2 border-foreground pt-3 font-mono text-sm font-bold">
        <Clock aria-hidden="true" class="size-4 shrink-0" />{urgentText}
      </p>
    {/if}
  </div>
</section>
