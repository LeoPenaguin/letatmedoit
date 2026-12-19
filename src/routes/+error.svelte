<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { Button } from '#lib/components/ui/button/index.ts'

  const lost = $derived(page.status === 404)
</script>

<svelte:head>
  <title>{lost ? "Page introuvable · L'État me doit" : "Ça n'a pas marché · L'État me doit"}</title>
</svelte:head>

<h1 class="text-6xl">{lost ? 'Rien ici' : "Ça n'a pas marché"}</h1>
<p class="mt-4">{page.error?.message ?? ''}</p>
<Button href={resolve('/')} class="mt-8">Revenir à l'accueil</Button>
