<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient } from '#lib/account/client.ts'

  // Better Auth sends back here with the token of the mail, or with an error when the link is too old.
  const token = page.url.searchParams.get('token') ?? ''
  const EXPIRED = "Ce lien n'est plus valable : demande-en un nouveau."

  let password = $state('')
  let error = $state(token ? '' : EXPIRED)
  let status = $state('')

  async function reset(event: SubmitEvent) {
    event.preventDefault()
    const result = await authClient.resetPassword({ newPassword: password, token })
    if (result.error) {
      error = EXPIRED
      return
    }
    status = "C'est fait : connecte-toi avec ton nouveau mot de passe."
  }
</script>

<svelte:head>
  <title>Nouveau mot de passe · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Choisis un nouveau mot de passe</h1>
<p role="status" class="mt-4 font-medium">{status}</p>
{#if status}
  <Button class="mt-6" href={resolve('/compte/connexion')} size="lg">Me connecter</Button>
{:else}
  <form class="mt-6 grid gap-5" onsubmit={reset}>
    <TextField
      id="password"
      label="Ton nouveau mot de passe"
      type="password"
      autocomplete="new-password"
      minlength={8}
      hint="8 caractères au moins."
      bind:value={password}
    />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    {#if error}
      <Button href={resolve('/compte/mot-de-passe-oublie')} variant="outline">Demander un nouveau lien</Button>
    {:else}
      <Button type="submit" size="lg">Enregistrer</Button>
    {/if}
  </form>
{/if}
