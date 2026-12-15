<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient, signInWithGoogle } from '#lib/account/client.ts'
  import { setAccountKey } from '#lib/sync/accountKey.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  let password = $state('')
  let error = $state('')
  // An account made with Google confirms by a recent sign-in instead: Better Auth wants one less than a day old.
  let signInAgain = $state(false)

  const ERRORS: Record<string, string> = {
    INVALID_PASSWORD: 'Mot de passe incorrect.',
    SESSION_EXPIRED: "Pour confirmer que c'est bien toi, reconnecte-toi avec Google, puis reviens ici.",
  }

  async function deleteAccount(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    const result = await authClient.deleteUser(data.hasPassword ? { password } : {})
    if (result.error) {
      signInAgain = result.error.code === 'SESSION_EXPIRED'
      error =
        ERRORS[result.error.code ?? ''] ?? "Ton compte n'a pas pu être supprimé. Vérifie ta connexion, puis réessaie."
      return
    }
    setAccountKey(undefined)
    await goto(resolve('/'))
  }

  async function confirmWithGoogle() {
    error = await signInWithGoogle(resolve('/compte/supprimer'))
  }
</script>

<svelte:head>
  <title>Supprimer ton compte · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Supprimer ton compte</h1>
<p class="mt-4">
  On efface ton compte et tous tes reçus chiffrés de notre serveur, pour de bon. Les reçus déjà sur tes appareils y
  restent : tu peux continuer sans compte.
</p>
<form class="mt-6 grid gap-5" onsubmit={deleteAccount}>
  {#if data.hasPassword}
    <TextField
      id="password"
      label="Ton mot de passe, pour confirmer"
      type="password"
      autocomplete="current-password"
      bind:value={password}
    />
  {/if}
  <p class="text-sm text-destructive" role="alert">{error}</p>
  {#if signInAgain}
    <Button variant="outline" size="lg" onclick={() => void confirmWithGoogle()}>Me reconnecter avec Google</Button>
  {/if}
  <Button type="submit" size="lg" variant="destructive">Supprimer mon compte</Button>
  <Button href={resolve('/')} variant="ghost">Garder mon compte</Button>
</form>
