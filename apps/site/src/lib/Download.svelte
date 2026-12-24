<script lang="ts">
  import { Badge } from '@letatmedoit/ui/components/ui/badge/index.ts'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { onMount } from 'svelte'
  import { detectSystem, MAC_DOWNLOAD, ordered, type System } from '#lib/download.ts'

  // Without JavaScript the Mac comes first; with it, the visitor's own system does.
  let detected: System['id'] | undefined = $state()
  onMount(() => {
    detected = detectSystem(navigator.userAgent)
  })
  const systems = $derived(ordered(detected))
</script>

<section id="telecharger" class="flex scroll-mt-8 flex-col gap-8" aria-labelledby="telecharger-titre">
  <h2 id="telecharger-titre" class="text-[32px] font-semibold">Télécharge l'appli</h2>
  <ul class="grid gap-4 md:grid-cols-2">
    {#each systems as system, index (system.id)}
      <li
        class={[
          'bg-card flex flex-wrap items-center justify-between gap-4 rounded-lg p-6',
          index === 0 && 'md:col-span-2',
        ]}
      >
        <div class="flex flex-col gap-1">
          <h3 class="text-[21px] font-semibold">{system.name}</h3>
          {#if system.id === detected}
            <p class="text-muted-foreground">C'est ton appareil.</p>
          {/if}
          {#if system.id === 'mac'}
            <p class="text-muted-foreground">macOS 14 ou plus récent, Mac Apple Silicon ou Intel.</p>
          {/if}
        </div>
        {#if system.ready}
          <Button size={index === 0 ? 'lg' : 'default'} href={MAC_DOWNLOAD}>Télécharger pour Mac</Button>
        {:else}
          <Badge variant="secondary">Bientôt</Badge>
        {/if}
      </li>
    {/each}
  </ul>
</section>
