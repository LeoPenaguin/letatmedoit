<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { pickFiles } from '#lib/reading.svelte.ts'

  // Dropped files are taken by the whole window: this is where to aim, and a button to pick them instead.
  // small: above the donations. medium: above the receipts to check. large: in the panel of the first launch.
  let { size = 'small' }: { size?: 'small' | 'medium' | 'large' } = $props()

  const ICONS = { medium: 'bg-accent text-primary size-12', large: 'bg-primary text-primary-foreground size-13' }
</script>

{#if size === 'small'}
  <button
    type="button"
    class="border-input hover:bg-accent flex min-h-15 shrink-0 items-center gap-3 rounded-md border-[1.5px] border-dashed px-4 py-2 text-left"
    onclick={pickFiles}
  >
    <Icon name="upload-minimalistic-bold-duotone" class="text-primary size-5.25" />
    <span class="flex flex-col">
      <span class="font-medium">Glissez vos reçus ici</span>
      <span class="text-muted-foreground text-xs">ou choisissez des fichiers</span>
    </span>
  </button>
{:else}
  <button
    type="button"
    class={[
      'flex w-full shrink-0 flex-col items-center justify-center rounded-md border-[1.5px] border-dashed px-4 py-6 text-center',
      size === 'large' ? 'min-h-68 border-current hover:bg-white/40' : 'border-input hover:bg-accent min-h-57',
    ]}
    onclick={pickFiles}
  >
    <span class={['mb-3 flex items-center justify-center rounded-full', ICONS[size]]}>
      <Icon name="upload-minimalistic-bold-duotone" class="size-5.25" />
    </span>
    <span class="text-[17px] font-semibold">Glissez vos reçus ici</span>
    <span class={['mt-1', size === 'medium' && 'text-muted-foreground']}>PDF, photo ou capture, un ou plusieurs</span>
  </button>
{/if}
