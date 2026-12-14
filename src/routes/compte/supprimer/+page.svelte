<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient } from '#lib/account/client.ts'
  import { setAccountKey } from '#lib/sync/accountKey.ts'

  let password = $state('')
  let error = $state('')

  async function deleteAccount(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    const result = await authClient.deleteUser({ password })
    if (result.error) {
      error =
        result.error.code === 'INVALID_PASSWORD'
          ? 'Mot de passe incorrect.'
          : "Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie."
      return
    }
    setAccountKey(undefined)
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Supprimer ton compte · L'État me doit</title>
</svelte:head>

<h1 class="text-3xl font-bold">Supprimer ton compte</h1>
<p class="mt-4">
  On efface ton compte et tous tes reçus chiffrés de notre serveur, pour de bon. Les reçus déjà sur tes appareils y
  restent : tu peux continuer sans compte.
</p>
<form class="mt-6 grid gap-5" onsubmit={deleteAccount}>
  <TextField
    id="password"
    label="Ton mot de passe, pour confirmer"
    type="password"
    autocomplete="current-password"
    bind:value={password}
  />
  <p class="text-sm text-destructive" role="alert">{error}</p>
  <Button type="submit" size="lg" variant="destructive">Supprimer mon compte</Button>
  <Button href={resolve('/')} variant="ghost">Garder mon compte</Button>
</form>
