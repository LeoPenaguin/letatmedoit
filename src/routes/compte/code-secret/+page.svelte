<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import RecoveryKeyNotice from '#lib/components/RecoveryKeyNotice.svelte'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { storeWrappedKeys } from '#lib/account/keys.ts'
  import { SECRET_CODE_HINT, secretCodeError } from '#lib/account/secretCode.ts'
  import { createKeys, unlockWithSecretCode, type NewKeys, type WrappedKeys } from '#lib/crypto/keys.ts'
  import { setAccountKey } from '#lib/sync/accountKey.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  let code = $state('')
  let confirmation = $state('')
  let error = $state('')
  let newKeys = $state<NewKeys>()

  async function create(event: SubmitEvent) {
    event.preventDefault()
    error = secretCodeError(code, confirmation)
    if (!error) newKeys = await createKeys(code)
  }

  // The keys reach the server only once the recovery key is noted: leaving before starts over, nothing is lost.
  async function keep(keys: NewKeys) {
    try {
      await storeWrappedKeys(keys.wrapped)
    } catch {
      error = "Tes clés n'ont pas pu être enregistrées. Vérifie ta connexion, puis réessaie."
      return
    }
    setAccountKey(keys.accountKey)
    await goto(resolve('/'))
  }

  async function unlock(event: SubmitEvent, wrapped: WrappedKeys) {
    event.preventDefault()
    try {
      setAccountKey(await unlockWithSecretCode(wrapped, code))
    } catch {
      error = "Ce n'est pas le bon code secret."
      return
    }
    await goto(resolve('/'))
  }
</script>

<svelte:head>
  <title>Ton code secret · L'État me doit</title>
</svelte:head>

{#if data.wrapped}
  {@const wrapped = data.wrapped}
  <h1 class="text-5xl sm:text-6xl">Entre ton code secret</h1>
  <form class="mt-6 grid gap-5" onsubmit={(event) => void unlock(event, wrapped)}>
    <TextField id="code" label="Ton code secret" type="password" autocomplete="off" bind:value={code} />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">Ouvrir mes reçus</Button>
    <Button href={resolve('/compte/cle-de-secours')} variant="ghost">Code secret oublié ?</Button>
  </form>
{:else if newKeys}
  {@const keys = newKeys}
  <h1 class="text-5xl sm:text-6xl">Ta clé de secours</h1>
  <div class="mt-6">
    <RecoveryKeyNotice recoveryKey={newKeys.recoveryKey} {error} onconfirm={() => void keep(keys)} />
  </div>
{:else}
  <h1 class="text-5xl sm:text-6xl">Choisis ton code secret</h1>
  <p class="mt-4">
    Ton code secret chiffre tes reçus sur ton appareil, avant tout envoi : sans lui, personne ne peut les lire, pas même
    nous. Il est différent de ton mot de passe, qui sert seulement à te connecter.
  </p>
  <form class="mt-6 grid gap-5" onsubmit={create}>
    <TextField
      id="code"
      label="Ton code secret"
      type="password"
      autocomplete="off"
      hint={SECRET_CODE_HINT}
      bind:value={code}
    />
    <TextField id="confirmation" label="Retape-le" type="password" autocomplete="off" bind:value={confirmation} />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">Continuer</Button>
  </form>
{/if}
