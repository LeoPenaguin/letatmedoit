<script lang="ts">
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient } from '#lib/account/client.ts'

  let email = $state('')
  let error = $state('')
  let status = $state('')

  async function changeEmail(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    const result = await authClient.changeEmail({ newEmail: email.trim(), callbackURL: resolve('/') })
    if (result.error) {
      error = "Ton mail n'a pas pu être changé. Vérifie l'adresse et ta connexion, puis réessaie."
      return
    }
    status =
      "On t'a envoyé un lien à ton adresse actuelle : ouvre-le pour confirmer. Un second lien arrivera ensuite sur la nouvelle."
  }
</script>

<svelte:head>
  <title>Changer ton mail · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Changer ton mail</h1>
<p role="status" class="mt-4 font-medium">{status}</p>
{#if !status}
  <form class="mt-6 grid gap-5" onsubmit={changeEmail}>
    <TextField id="email" label="Ton nouveau mail" type="email" autocomplete="email" bind:value={email} />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">Changer mon mail</Button>
  </form>
{/if}
<Button class="mt-3 w-full" href={resolve('/compte')} variant="ghost">Retour à mon compte</Button>
