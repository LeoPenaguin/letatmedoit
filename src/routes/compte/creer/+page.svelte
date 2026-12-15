<script lang="ts">
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient, authErrorMessage, signInWithGoogle } from '#lib/account/client.ts'

  let email = $state('')
  let password = $state('')
  let error = $state('')
  let status = $state('')

  async function signUp(event: SubmitEvent) {
    event.preventDefault()
    error = ''
    const callbackURL = resolve('/compte/code-secret')
    const result = await authClient.signUp.email({ email: email.trim(), password, name: '', callbackURL })
    if (result.error) {
      error = authErrorMessage(result.error.status)
      return
    }
    status = `C'est presque fini : clique sur le lien qu'on vient d'envoyer à ${email.trim()} pour confirmer ton adresse.`
  }
  async function continueWithGoogle() {
    error = await signInWithGoogle(resolve('/compte/code-secret'))
  }
</script>

<svelte:head>
  <title>Crée ton compte · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Crée ton compte</h1>
<p role="status" class="mt-4 font-medium">{status}</p>
{#if !status}
  <p class="mt-2">
    Ton compte sert à retrouver tes reçus sur tous tes appareils. Ton mail et ton mot de passe servent seulement à te
    connecter : tes reçus seront chiffrés avec un code secret à part, que personne d'autre ne connaît.
  </p>
  <form class="mt-6 grid gap-5" onsubmit={signUp}>
    <TextField id="email" label="Ton mail" type="email" autocomplete="email" bind:value={email} />
    <TextField
      id="password"
      label="Ton mot de passe"
      type="password"
      autocomplete="new-password"
      minlength={8}
      hint="8 caractères au moins."
      bind:value={password}
    />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">Créer mon compte</Button>
    <Button variant="outline" size="lg" onclick={() => void continueWithGoogle()}>Continuer avec Google</Button>
    <Button href={resolve('/compte/connexion')} variant="ghost">Déjà un compte ? Connecte-toi</Button>
  </form>
{/if}
