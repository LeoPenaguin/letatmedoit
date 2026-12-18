<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { authClient } from '#lib/account/client.ts'
  import { setAccountKey } from '#lib/sync/accountKey.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  // The receipts stay on this device; only the account key is forgotten.
  async function signOut() {
    await authClient.signOut()
    setAccountKey(undefined)
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Ton compte · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Ton compte</h1>
<dl class="mt-6 grid gap-1">
  <dt class="text-sm text-muted-foreground">Ton mail</dt>
  <dd class="font-medium break-all">{data.email}</dd>
  <dt class="mt-3 text-sm text-muted-foreground">Tu te connectes avec</dt>
  <dd class="font-medium">{data.hasPassword ? 'ton mail et ton mot de passe' : 'Google'}</dd>
</dl>
<nav class="mt-6 grid gap-3" aria-label="Ton compte">
  <Button href={resolve('/compte/mail')} variant="outline">Changer mon mail</Button>
  {#if data.hasPassword}
    <Button href={resolve('/compte/mot-de-passe')} variant="outline">Changer mon mot de passe</Button>
  {/if}
  <Button variant="outline" onclick={() => void signOut()}>Me déconnecter</Button>
  <Button href={resolve('/compte/supprimer')} variant="ghost">Supprimer mon compte</Button>
  <Button href={resolve('/')} variant="ghost">Retour à mes reçus</Button>
</nav>
