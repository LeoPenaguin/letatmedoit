<script lang="ts">
  // The State's part and the person's, side by side. sentence: what VoiceOver reads in place of the bar.
  type Props = { statePercent: number; stateText: string; yourText: string; sentence: string }
  let { statePercent, stateText, yourText, sentence }: Props = $props()

  // Outside these limits, one part is too small for its text: both texts go under it.
  const below = $derived(statePercent < 35 || statePercent > 76)
</script>

{#snippet texts(name: string, text: string)}
  <span>{name}</span>
  <span class="font-semibold">{text}</span>
{/snippet}

<div role="img" aria-label={sentence} class="@container">
  <div class="flex gap-0.75">
    {#if statePercent > 0}
      <div
        style:flex-grow={statePercent}
        class="bg-primary text-primary-foreground flex h-11 min-w-0 basis-0 items-center rounded-l-lg rounded-r-xs"
      >
        <span class={['hidden w-full justify-between gap-2 px-3.5 whitespace-nowrap', !below && '@lg:flex']}>
          {@render texts("L'État", stateText)}
        </span>
      </div>
    {/if}
    {#if statePercent < 100}
      <div
        style:flex-grow={100 - statePercent}
        class="flex h-11 min-w-0 basis-0 items-center rounded-l-xs rounded-r-lg bg-white"
      >
        <span class={['hidden w-full justify-between gap-2 px-3.5 whitespace-nowrap', !below && '@lg:flex']}>
          {@render texts('Vous', yourText)}
        </span>
      </div>
    {/if}
  </div>
  <div class={['mt-2 flex flex-wrap justify-between gap-x-4', !below && '@lg:hidden']}>
    <span class="flex gap-2">{@render texts("L'État", stateText)}</span>
    <span class="flex gap-2">{@render texts('Vous', yourText)}</span>
  </div>
</div>
