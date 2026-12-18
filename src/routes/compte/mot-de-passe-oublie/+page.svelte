<script lang="ts">
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient, authErrorMessage } from '#lib/account/client.ts'

  let email = $state('')
  let error = $state('')
  let status = $state('')

  async function requestReset(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    const redirectTo = resolve('/compte/nouveau-mot-de-passe')
    const result = await authClient.requestPasswordReset({ email: email.trim(), redirectTo })
    if (result.error) {
      error = authErrorMessage(result.error.status)
      return
    }
    // The same answer whether the account exists or not: nobody can test which addresses have one.
    status = `Si un compte existe pour ${email.trim()}, tu vas recevoir un mail avec un lien pour choisir un nouveau mot de passe.`
  }
</script>

<svelte:head>
  <title>Mot de passe oublié · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Mot de passe oublié</h1>
<p role="status" class="mt-4 font-medium">{status}</p>
{#if !status}
  <p class="mt-2">Tes reçus ne changent pas : ils restent protégés par ton code secret, pas par ton mot de passe.</p>
  <form class="mt-6 grid gap-5" onsubmit={requestReset}>
    <TextField id="email" label="Ton mail" type="email" autocomplete="email" bind:value={email} />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">M'envoyer un lien</Button>
  </form>
{/if}
