<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import { flip } from 'svelte/animate'
  import { scale } from 'svelte/transition'

  // The home header: what the app stands for, as tags, around the bar of the site (bar), which sits still in the
  // middle row. Every few seconds one tag shrinks away and
  // another cause grows in at a random place, its neighbours sliding to make room. It never pauses, a choice of the
  // owner against WCAG 2.2.2 (see CLAUDE.md); with reduced motion the tags stand still. Screen readers get the
  // whole list once, still: the moving tags are hidden from them.
  const CAUSES = [
    'Antifascisme',
    'La paix',
    'Contre la faim',
    'Contre le validisme',
    "Contre l'antisémitisme",
    'Contre le racisme',
    "Contre l'islamophobie",
    'Accueil des exilés',
    'Égalité femmes-hommes',
    'Contre les féminicides',
    'Droits LGBTQIA+',
    'Contre le mal-logement',
    'Contre la pauvreté',
    'Justice climatique',
    'Biodiversité',
    'Accès aux soins',
    'Droits des enfants',
    'Éducation populaire',
    'Accès à la culture',
    'Droits humains',
    'Médias libres',
    'Droits syndicaux',
    'Solidarité internationale',
    "Contre l'isolement des aînés",
    'Libertés publiques',
    "Le droit à l'IVG",
    'Contre le sexisme',
    'Contre la transphobie',
    'Régularisation des sans-papiers',
    'Accueil des mineurs isolés',
    'Contre les violences policières',
    'Droits des personnes détenues',
    'Droits des peuples autochtones',
    'Contre le travail des enfants',
    "Accès à l'eau",
    'Agriculture paysanne',
    'Commerce équitable',
    'Contre la précarité étudiante',
    'Contre la précarité menstruelle',
    'Santé mentale',
    'Lutte contre le sida',
    "Contre l'illettrisme",
    "Lanceurs d'alerte",
    "Contre l'évasion fiscale",
    'Désarmement nucléaire',
    'Protection des animaux',
    'Inclusion numérique',
    "Aide d'urgence",
    'Mémoire de la Résistance',
    'Contre la surveillance',
    'Contre la grossophobie',
    "Contre l'antitsiganisme",
    'Accès à la contraception',
    "Contre l'excision",
    'Contre les mariages forcés',
    'Contre la traite humaine',
    'Contre la peine de mort',
    'Contre la torture',
    'Protection des océans',
    'Contre la déforestation',
    'Économie sociale et solidaire',
    'Caisses de grève',
    'Contre le harcèlement scolaire',
    'Soutien aux aidants',
    'Recherche médicale',
    'Contre la désinformation',
    'Accès à la justice',
    'Droit aux vacances',
    'Sport accessible',
    'Contre le surendettement',
    "Insertion par l'emploi",
    'Familles monoparentales',
    'Sauvetage en mer',
    'Logiciels libres',
    'Contre les ultra-riches',
    "Contre l'aliénation au travail",
    'Contre les génocides',
    'Contre la colonisation',
  ]
  let { bar }: { bar: Snippet } = $props()

  // Fixed rows, never wrapping: a tag only ever moves sideways, within its own row. More per row than fit, so the
  // rows run off both edges of the screen instead of ending in a ragged middle. The bar is two rows high: rows
  // MIDDLE to MIDDLE + 1 sit on its left, the next two on its right.
  const ROW_COUNT = 8
  const MIDDLE = 2
  const PER_ROW = 8
  const SWAP_EVERY_MS = 1800
  const MOVE_MS = 600
  // Every fourth cause in yellow, so the wall is not all one colour.
  const HIGHLIGHTED = new Set(CAUSES.filter((_, index) => index % 4 === 0))
  // Hand-drawn pills: the same 2px outline everywhere, but each corner rounded a little differently and the tag a
  // little tilted, drawn once per cause at load so a tag keeps its shape while it moves.
  const PILL_RADIUS_PX = [14, 26] // a tag is about 36px high: around half of it reads as a pill
  const TILT_DEG = 2.5
  const between = ([low, high]: number[]) => Math.round(low + Math.random() * (high - low))
  const SHAPES = Object.fromEntries(
    CAUSES.map((cause) => {
      const radii = Array.from({ length: 8 }, () => `${String(between(PILL_RADIUS_PX))}px`)
      return [
        cause,
        {
          radius: `${radii.slice(0, 4).join(' ')} / ${radii.slice(4).join(' ')}`,
          rotate: `${String((Math.random() * 2 - 1) * TILT_DEG)}deg`,
        },
      ]
    }),
  )

  // Sorting on one random key per cause gives every order the same chance (a random comparator would not).
  const order = CAUSES.map((cause) => ({ cause, key: Math.random() }))
    .toSorted((one, other) => one.key - other.key)
    .map(({ cause }) => cause)
  let rows = $state(Array.from({ length: ROW_COUNT }, (_, row) => order.slice(row * PER_ROW, (row + 1) * PER_ROW)))
  let waiting = order.slice(ROW_COUNT * PER_ROW)

  const randomIndex = (length: number) => Math.floor(Math.random() * length)

  // In a random row, one tag leaves and the cause that waited longest comes in at a random place of that same row;
  // the one that left waits its turn.
  function swap() {
    const row = randomIndex(ROW_COUNT)
    const leaving = randomIndex(PER_ROW)
    const [coming, ...rest] = waiting
    waiting = [...rest, rows[row][leaving]]
    rows[row] = rows[row].toSpliced(leaving, 1).toSpliced(randomIndex(PER_ROW), 0, coming)
  }

  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(swap, SWAP_EVERY_MS)
    return () => clearInterval(timer)
  })
</script>

{#snippet tags(row: string[], align: string)}
  <ul aria-hidden="true" class={['flex gap-2', align]}>
    {#each row as cause (cause)}
      <li
        animate:flip={{ duration: MOVE_MS }}
        transition:scale={{ duration: MOVE_MS, start: 0.4 }}
        class={[
          'shrink-0 border-2 px-3 py-0.5 font-display text-base whitespace-nowrap uppercase sm:text-xl',
          HIGHLIGHTED.has(cause)
            ? 'border-accent bg-accent text-accent-foreground'
            : 'border-background text-background',
        ]}
        style:border-radius={SHAPES[cause].radius}
        style:rotate={SHAPES[cause].rotate}
      >
        {cause}
      </li>
    {/each}
  </ul>
{/snippet}

<!-- justify-center, justify-end, justify-start with too much in them: a row runs off the screen's edges, never wraps. -->
<div class="flex flex-col gap-2 overflow-hidden bg-foreground pt-[max(env(safe-area-inset-top),0.5rem)] pb-2">
  <ul class="sr-only" aria-label="Ce qu'on défend">
    {#each CAUSES as cause (cause)}
      <li>{cause}</li>
    {/each}
  </ul>
  {#each rows.slice(0, MIDDLE) as row, index (index)}
    {@render tags(row, 'justify-center')}
  {/each}
  <div class="flex items-stretch gap-2">
    <div class="flex min-w-0 flex-1 flex-col justify-center gap-2 overflow-hidden">
      {@render tags(rows[MIDDLE], 'justify-end')}
      {@render tags(rows[MIDDLE + 1], 'justify-end')}
    </div>
    <!-- Above the tags beside it, which are cut at its edges: none may ever cover what the bar lets one click. -->
    <div class="relative z-10 w-[min(calc(100vw-3rem),36rem)] shrink-0">{@render bar()}</div>
    <div class="flex min-w-0 flex-1 flex-col justify-center gap-2 overflow-hidden">
      {@render tags(rows[MIDDLE + 2], 'justify-start')}
      {@render tags(rows[MIDDLE + 3], 'justify-start')}
    </div>
  </div>
  {#each rows.slice(MIDDLE + 4) as row, index (index)}
    {@render tags(row, 'justify-center')}
  {/each}
</div>
