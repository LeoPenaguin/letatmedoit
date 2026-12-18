<script lang="ts">
  import { formatEuros, today } from '#lib/format.ts'
  import { canCorrectOnline } from '#lib/tax/rules/index.ts'
  import type { PageProps } from './$types'

  // Steps from impots.gouv.fr:
  // https://www.impots.gouv.fr/particulier/questions/jai-fait-des-dons-une-association-que-puis-je-deduire
  // https://www.impots.gouv.fr/particulier/questions/comment-puis-je-contester-mon-avis-dimpot-sur-le-revenu-et-de-prelevements
  let { data }: PageProps = $props()
  const year = $derived(String(data.recap.taxYear))
  const boxes = $derived(data.result.boxes.map(({ box, amountCents }) => `case ${box} : ${formatEuros(amountCents)}`))
  const route = $derived.by(() => {
    if (data.recap.status === 'toDeclare') return 'declaration'
    return canCorrectOnline(data.recap.taxYear, today()) ? 'correction' : 'claim'
  })
</script>

{#snippet boxSteps()}
  <li>
    À l'étape 3, dans la partie « Charges », coche « Réductions et crédits d'impôt », puis clique sur « Suivant ».
  </li>
  <li>
    Remplis ces cases :
    <ul class="my-3 flex flex-wrap gap-2">
      {#each data.result.boxes as { box, amountCents } (box)}
        <li class="bg-primary px-3 py-1.5 font-mono font-extrabold text-primary-foreground">
          {`Case ${box} : ${formatEuros(amountCents)}`}
        </li>
      {/each}
    </ul>
    <p class="border-2 border-foreground bg-accent p-3 font-mono text-sm text-accent-foreground">
      Astuce : tape le nom de la case dans la barre de recherche en haut de la page.
    </p>
  </li>
{/snippet}

<svelte:head>
  <title>{`Déclarer tes dons ${year} · L'État me doit`}</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">{`Déclarer tes dons ${year}, pas à pas`}</h1>
<p class="mt-4 font-mono text-sm">{data.recap.message}</p>

<ol class="mt-6 grid list-[decimal-leading-zero] gap-4 pl-8 marker:font-mono marker:font-extrabold marker:text-primary">
  {#if route === 'declaration'}
    <li>Connecte-toi à ton espace particulier sur impots.gouv.fr et ouvre ta déclaration de revenus en ligne.</li>
    {@render boxSteps()}
    <li>Termine ta déclaration et signe-la.</li>
  {:else if route === 'correction'}
    <li>
      Connecte-toi à ton espace particulier sur impots.gouv.fr, depuis un ordinateur, et clique sur « Accéder à la
      correction en ligne ».
    </li>
    {@render boxSteps()}
    <li>Valide ta déclaration corrigée : tu recevras un nouvel avis d'impôt.</li>
  {:else}
    <li>Connecte-toi à ton espace particulier sur impots.gouv.fr et ouvre ta messagerie sécurisée.</li>
    <li>Clique sur « Écrire », puis « Réclamation, contestation », puis « Impôt sur le revenu ».</li>
    <li>{`Choisis l'année des revenus ${year}.`}</li>
    <li>
      Écris ta demande, par exemple :
      <blockquote class="mt-2 border-2 border-foreground bg-card p-3 font-mono text-sm">
        {`Bonjour, j'ai oublié de déclarer des dons faits en ${year}. Je demande la réduction d'impôt correspondante : ${boxes.join(', ')}. Mes reçus sont joints. Merci.`}
      </blockquote>
    </li>
    <li>Ajoute tes reçus en pièces jointes sur l'écran récapitulatif, puis envoie.</li>
  {/if}
</ol>
<p class="mt-6 text-sm text-muted-foreground">
  {route === 'claim'
    ? 'Garde aussi tes reçus de ton côté, en cas de contrôle.'
    : "Tu n'envoies pas tes reçus : garde-les en cas de contrôle."}
</p>
