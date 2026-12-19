<script lang="ts">
  // A donation drawn as a retro file icon: a sheet of paper with a dog-ear, opened by clicking anywhere on it. Put it
  // in a grid (see YearSection). dashed: a draft, still to check. muted: an archived sheet, no longer to act on.
  let {
    href,
    title,
    detail,
    aside,
    dashed = false,
    muted = false,
  }: { href: string; title: string; detail: string; aside: string; dashed?: boolean; muted?: boolean } = $props()

  // The sheet is two clipped layers: the ink outline, then the paper 2px inside. The inner cut is a little smaller so
  // that the diagonal edge keeps the same 2px of ink as the straight ones. drop-shadow follows the cut, box-shadow
  // would not.
  const OUTER = '[clip-path:polygon(0_0,calc(100%-24px)_0,100%_24px,100%_100%,0_100%)]'
  const INNER = '[clip-path:polygon(0_0,calc(100%-23px)_0,100%_23px,100%_100%,0_100%)]'
</script>

<article class="group relative h-full drop-shadow-[4px_4px_0_var(--foreground)]">
  <div
    class={[
      'h-full p-0.5',
      OUTER,
      dashed ? 'bg-[repeating-linear-gradient(45deg,var(--foreground)_0_6px,transparent_6px_10px)]' : 'bg-foreground',
    ]}
  >
    <div
      class={[
        'flex h-full min-h-36 flex-col gap-1 bg-card p-3 pr-8 group-focus-within:bg-accent group-hover:bg-accent',
        INNER,
        muted && 'text-muted-foreground',
      ]}
    >
      <h3 class="line-clamp-3 font-sans text-sm font-semibold normal-case wrap-break-word">
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href comes resolved from the caller -->
        <a {href} class="after:absolute after:inset-0">{title}</a>
      </h3>
      <p class="text-xs wrap-break-word text-muted-foreground">{detail}</p>
      <p class="mt-auto font-display text-2xl/none">{aside}</p>
    </div>
  </div>
  <!-- The folded flap, in the corner the sheet leaves out: ink, then a lighter paper 2px inside. -->
  <span
    aria-hidden="true"
    class="absolute top-0 right-0 size-6 bg-foreground [clip-path:polygon(0_0,0_100%,100%_100%)]"
  >
    <span
      class="absolute inset-0 bg-muted [clip-path:polygon(2px_5px,2px_calc(100%-2px),calc(100%-5px)_calc(100%-2px))]"
    ></span>
  </span>
</article>
