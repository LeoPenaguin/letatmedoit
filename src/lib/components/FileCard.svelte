<script lang="ts">
  // A donation drawn as a big hand-made tag, the same family as the tags of the home header: an imperfect rounded
  // outline, a punched hole, opened by clicking anywhere on it. Put it in a grid (see YearSection). dashed: a draft,
  // still to check. muted: an archived one, no longer to act on.
  let {
    href,
    title,
    detail,
    aside,
    dashed = false,
    muted = false,
  }: { href: string; title: string; detail: string; aside: string; dashed?: boolean; muted?: boolean } = $props()

  const RADIUS_PX = [12, 30]
  // Each tag its own corners, drawn from its title so that it keeps them from one visit to the next.
  const radius = $derived.by(() => {
    let seed = Array.from({ length: title.length }, (_, i) => title.charCodeAt(i)).reduce(
      (hash, code) => (hash * 31 + code) % 2_147_483_647,
      7,
    )
    const radii = Array.from({ length: 8 }, () => {
      seed = (seed * 48_271) % 2_147_483_647
      return `${String(RADIUS_PX[0] + (seed % (RADIUS_PX[1] - RADIUS_PX[0])))}px`
    })
    return `${radii.slice(0, 4).join(' ')} / ${radii.slice(4).join(' ')}`
  })
</script>

<article
  class={[
    'group relative flex h-full min-h-36 flex-col gap-1 border-2 border-foreground bg-card p-4 pr-9 shadow-hard',
    'focus-within:bg-accent hover:bg-accent',
    dashed && 'border-dashed',
    muted && 'text-muted-foreground',
  ]}
  style:border-radius={radius}
>
  <!-- The punched hole of a tag. -->
  <span
    aria-hidden="true"
    class="absolute top-3.5 right-3.5 size-3 rounded-full border-2 border-foreground bg-background"
  ></span>
  <h3 class="line-clamp-3 font-sans text-sm font-semibold normal-case wrap-break-word">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- href comes resolved from the caller -->
    <a {href} class="after:absolute after:inset-0">{title}</a>
  </h3>
  <p class="text-xs wrap-break-word text-muted-foreground">{detail}</p>
  <p class="mt-auto font-display text-2xl/none">{aside}</p>
</article>
