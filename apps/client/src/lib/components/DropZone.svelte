<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { dropped } from '#lib/droppedFiles.svelte.ts'
  import { ADD } from '#lib/navigation.ts'

  let input: HTMLInputElement | undefined = $state()

  // Dropped files are taken by the whole window: this is where to aim, and a button to pick them instead.
  function onchange() {
    dropped.files.push(...(input?.files ?? []))
    if (input) input.value = ''
    void goto(resolve(ADD.path))
  }
</script>

<button
  type="button"
  class="border-input hover:bg-accent flex min-h-15 shrink-0 items-center gap-3 rounded-md border-[1.5px] border-dashed px-4 py-2 text-left"
  onclick={() => input?.click()}
>
  <Icon name="upload-minimalistic-bold-duotone" class="text-primary size-5.25" />
  <span class="flex flex-col">
    <span class="font-medium">Glissez vos reçus ici</span>
    <span class="text-muted-foreground text-xs">ou choisissez des fichiers</span>
  </span>
</button>
<input bind:this={input} type="file" multiple accept="application/pdf,image/*" hidden {onchange} />
