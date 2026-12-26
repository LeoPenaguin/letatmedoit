<script lang="ts">
  import * as Resizable from '@letatmedoit/ui/components/ui/resizable/index.ts'
  import type { Snippet } from 'svelte'

  // Two columns, the first with a width the person can change, by mouse or with the arrow keys. In pixels, so that a
  // larger window gives its room to the second one, as in other Mac apps.
  type Props = {
    name: string
    label: string
    sizes: { min: number; usual: number; max: number }
    first: Snippet | undefined
    second: Snippet
    firstClass?: string
    secondClass?: string
    handleClass?: string
  }
  let { name, label, sizes, first, second, firstClass, secondClass, handleClass }: Props = $props()

  const storageKey = $derived(`column-${name}`)
  let total = $state(0)
  let chosen = $derived(Number(localStorage.getItem(storageKey)) || sizes.usual)

  // The component counts in percentages of the whole.
  const share = (pixels: number) => (total > 0 ? Math.min(100, (pixels / total) * 100) : 0)

  function keep([percent = 0]: number[]) {
    // Hidden or alone, a column says nothing about the wanted width.
    if (!first || total === 0) return
    chosen = Math.round((percent * total) / 100)
    localStorage.setItem(storageKey, String(chosen))
  }
</script>

<div bind:clientWidth={total} class="flex min-w-0 flex-1">
  <Resizable.PaneGroup
    direction="horizontal"
    keyboardResizeBy={share(16)}
    class="max-sm:h-auto! max-sm:flex-col! max-sm:overflow-visible!"
    onLayoutChange={keep}
  >
    {#if first}
      <Resizable.Pane
        order={1}
        defaultSize={share(chosen)}
        minSize={share(sizes.min)}
        maxSize={share(sizes.max)}
        class={['max-sm:flex-none! max-sm:overflow-visible!', firstClass]}
      >
        {@render first()}
      </Resizable.Pane>
      <!-- Wider than the line it draws, to be easy to catch. -->
      <Resizable.Handle
        aria-label={label}
        class={['z-10 after:w-2.5 hover:bg-primary/40 data-active:bg-primary/40', handleClass]}
      />
    {/if}
    <Resizable.Pane order={2} class={['max-sm:overflow-visible!', secondClass]}>
      {@render second()}
    </Resizable.Pane>
  </Resizable.PaneGroup>
</div>
