<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Card from '@letatmedoit/ui/components/ui/card/index.ts'
  import { example } from '#lib/example.ts'
  import Download from '#lib/Download.svelte'
  import Hostings from '#lib/Hostings.svelte'
  import OpenCode from '#lib/OpenCode.svelte'
  import Questions from '#lib/Questions.svelte'

  const { taxYear, gifts, boxes, reduction } = example()

  // What search engines read about the app: only what exists, the Mac app, free.
  const STRUCTURED = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: "L'État me doit",
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'macOS 14',
    inLanguage: 'fr',
    license: 'https://www.gnu.org/licenses/agpl-3.0.html',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  }

  const STEPS = [
    { title: 'Tu ajoutes ton reçu.', text: 'Une photo, un PDF ou une capture, un ou plusieurs à la fois.' },
    { title: "L'appli le lit, tu vérifies.", text: "Elle remplit ce qu'elle a lu. Tu corriges si besoin." },
    { title: 'Tu recopies le montant.', text: 'Elle te dit quoi écrire, et dans quelle case.' },
  ]
</script>

<svelte:head>
  <title>L'État me doit : tes dons baissent tes impôts</title>
  <meta
    name="description"
    content="L'appli lit tes reçus de dons et te dit quel montant écrire dans ta déclaration, et dans quelle case. Gratuite, sans compte, au code ouvert."
  />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="fr_FR" />
  <meta property="og:title" content="L'État me doit : tes dons baissent tes impôts" />
  <meta
    property="og:description"
    content="L'appli lit tes reçus de dons et te dit quel montant écrire dans ta déclaration, et dans quelle case."
  />
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- a constant written here, never visitor input -->
  {@html `<script type="application/ld+json">${JSON.stringify(STRUCTURED)}</script>`}
</svelte:head>

<section class="grid items-center gap-12 md:grid-cols-[3fr_2fr]" aria-labelledby="accroche">
  <div class="flex flex-col gap-6">
    <h1 id="accroche" class="text-[44px] leading-tight font-semibold">
      Tes dons baissent tes impôts. N'en oublie aucun.
    </h1>
    <p class="text-[19px]">
      L'appli lit tes reçus de dons et te dit quel montant écrire dans ta déclaration, et dans quelle case. Tes reçus
      restent là où tu le décides.
    </p>
    <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Button size="lg" href="#telecharger">Télécharger l'appli</Button>
      <a href="#ou-vont-tes-recus" class="underline underline-offset-4">Voir où vont mes reçus</a>
    </div>
    <p class="text-muted-foreground">Gratuit, sans compte pour commencer, et au code ouvert à tout le monde.</p>
  </div>

  <Card.Root>
    <Card.Header>
      <Card.Description>Exemple fictif</Card.Description>
      <Card.Title><h2 class="text-[21px] font-semibold">{`Tes dons de ${String(taxYear)}`}</h2></Card.Title>
    </Card.Header>
    <Card.Content class="flex flex-col gap-4">
      <ul class="flex flex-col gap-1">
        {#each gifts as gift (gift)}
          <li>{gift}</li>
        {/each}
      </ul>
      <ul class="flex flex-col gap-1">
        {#each boxes as { box, amount } (box)}
          <li>Écris <strong>{amount}</strong> dans la case <strong>{box}</strong>.</li>
        {/each}
      </ul>
      <p class="text-[21px] font-semibold">{`Ton impôt baisse de ${reduction}.`}</p>
    </Card.Content>
  </Card.Root>
</section>

<Hostings />

<section class="flex flex-col gap-8" aria-labelledby="etapes">
  <h2 id="etapes" class="text-[32px] font-semibold">Quelques minutes par an suffisent</h2>
  <ol class="grid gap-6 md:grid-cols-3">
    {#each STEPS as { title, text }, index (title)}
      <li class="bg-card flex flex-col gap-2 rounded-lg p-6">
        <span class="text-primary text-[32px] font-semibold" aria-hidden="true">{index + 1}</span>
        <h3 class="text-[21px] font-semibold">{title}</h3>
        <p>{text}</p>
      </li>
    {/each}
  </ol>
</section>

<OpenCode />

<Download />

<Questions />
