<script lang="ts">
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient } from '#lib/account/client.ts'

  let currentPassword = $state('')
  let newPassword = $state('')
  let error = $state('')
  let status = $state('')

  async function changePassword(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    // The other devices are signed out: whoever knew the old password loses access.
    const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true })
    if (result.error) {
      error =
        result.error.code === 'INVALID_PASSWORD'
          ? 'Mot de passe actuel incorrect.'
          : "Ton mot de passe n'a pas pu être changé. Vérifie ta connexion, puis réessaie."
      return
    }
    status = "C'est fait. Sur tes autres appareils, reconnecte-toi avec ton nouveau mot de passe."
  }
</script>

<svelte:head>
  <title>Changer ton mot de passe · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Changer ton mot de passe</h1>
<p role="status" class="mt-4 font-medium">{status}</p>
{#if !status}
  <form class="mt-6 grid gap-5" onsubmit={changePassword}>
    <TextField
      id="current-password"
      label="Ton mot de passe actuel"
      type="password"
      autocomplete="current-password"
      bind:value={currentPassword}
    />
    <TextField
      id="new-password"
      label="Ton nouveau mot de passe"
      type="password"
      autocomplete="new-password"
      minlength={8}
      hint="8 caractères au moins."
      bind:value={newPassword}
    />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">Changer mon mot de passe</Button>
  </form>
{/if}
<Button class="mt-3 w-full" href={resolve('/compte')} variant="ghost">Retour à mon compte</Button>
