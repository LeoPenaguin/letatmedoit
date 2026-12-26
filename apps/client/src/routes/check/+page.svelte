<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { donations } from '#lib/donations.svelte.ts'

  // Straight to the first receipt that waits.
  $effect(() => {
    const first = donations.drafts.at(0)
    if (first) void goto(resolve('/check/[id]', { id: first.id }), { replace: true })
  })
</script>

<svelte:head>
  <title>À vérifier</title>
</svelte:head>

<div class="flex flex-col gap-6">
  <h1 class="text-[32px] font-semibold">À vérifier</h1>
  {#if donations.loaded && donations.drafts.length === 0}
    <p>Aucun reçu à vérifier.</p>
  {/if}
</div>
