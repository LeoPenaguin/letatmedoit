<script lang="ts">
  import { resolve } from '$app/paths'
  import { Button } from '#lib/components/ui/button/index.ts'
</script>

<svelte:head>
  <title>Ton compte · L'État me doit</title>
</svelte:head>

<h1 class="text-3xl font-bold">Ton compte</h1>
<nav class="mt-6 grid gap-3" aria-label="Ton compte">
  <Button href={resolve('/compte/mail')} variant="outline">Changer mon mail</Button>
  <Button href={resolve('/compte/mot-de-passe')} variant="outline">Changer mon mot de passe</Button>
  <Button href={resolve('/compte/supprimer')} variant="ghost">Supprimer mon compte</Button>
  <Button href={resolve('/')} variant="ghost">Retour à mes reçus</Button>
</nav>
