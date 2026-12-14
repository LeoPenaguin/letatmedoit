<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient, authErrorMessage } from '#lib/account/client.ts'

  let email = $state('')
  let password = $state('')
  let error = $state('')

  async function signIn(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    const result = await authClient.signIn.email({ email: email.trim(), password })
    if (result.error) {
      error = authErrorMessage(result.error.status)
      return
    }
    await goto(resolve('/compte/code-secret'))
  }
</script>

<svelte:head>
  <title>Connecte-toi · L'État me doit</title>
</svelte:head>

<h1 class="text-3xl font-bold">Connecte-toi</h1>
<form class="mt-6 grid gap-5" onsubmit={signIn}>
  <TextField id="email" label="Ton mail" type="email" autocomplete="email" bind:value={email} />
  <TextField
    id="password"
    label="Ton mot de passe"
    type="password"
    autocomplete="current-password"
    bind:value={password}
  />
  <p class="text-sm text-destructive" role="alert">{error}</p>
  <Button type="submit" size="lg">Me connecter</Button>
  <Button href={resolve('/compte/mot-de-passe-oublie')} variant="ghost">Mot de passe oublié ?</Button>
  <Button href={resolve('/compte/creer')} variant="ghost">Pas encore de compte ? Crée-le</Button>
</form>
