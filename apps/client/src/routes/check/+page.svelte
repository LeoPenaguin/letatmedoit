<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { donations } from '#lib/donations.svelte.ts'
  import { reading } from '#lib/reading.svelte.ts'

  // Room for the list and a receipt: straight to the first one that waits. The list alone is the screen otherwise.
  const isWide = new MediaQuery('min-width: 1000px')

  $effect(() => {
    const first = donations.drafts.at(0)
    if (first && isWide.current) void goto(resolve('/check/[id]', { id: first.id }), { replace: true })
  })
</script>

<svelte:head>
  <title>À vérifier</title>
</svelte:head>

<p class="text-muted-foreground m-auto p-7">
  {reading.queue.length > 0 ? 'Lecture en cours…' : 'Aucun reçu à vérifier.'}
</p>
