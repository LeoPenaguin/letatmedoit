<script lang="ts" module>
  // Solar icons, by 480 Design, CC BY 4.0, colours changed: only the ones in use are copied here.
  import solar from './solar.json' with { type: 'json' }

  export type IconName = keyof typeof solar
  type Path = { d: string; accent?: boolean; evenodd?: boolean; line?: boolean }
</script>

<script lang="ts">
  import type { SVGAttributes } from 'svelte/elements'

  // Decorative, always: the words next to it, or the name of the button, say the same thing.
  let { name, class: className = 'size-4.25', ...rest }: SVGAttributes<SVGSVGElement> & { name: IconName } = $props()

  const paths = $derived<Path[]>(solar[name])
</script>

<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" class={['shrink-0', className]} {...rest}>
  {#each paths as { d, accent, evenodd, line }, index (index)}
    {#if line}
      <path {d} stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    {:else}
      <path
        {d}
        fill={accent ? 'var(--icon-accent, currentColor)' : 'currentColor'}
        fill-rule={evenodd ? 'evenodd' : undefined}
      />
    {/if}
  {/each}
</svg>
