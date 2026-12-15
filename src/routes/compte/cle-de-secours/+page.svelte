<script lang="ts">
  import { goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import TextField from '#lib/components/TextField.svelte'
  import { Button } from '#lib/components/ui/button/index.ts'
  import { storeWrappedKeys } from '#lib/account/keys.ts'
  import { SECRET_CODE_HINT, secretCodeError } from '#lib/account/secretCode.ts'
  import { changeSecretCode, unlockWithRecoveryKey, type WrappedKeys } from '#lib/crypto/keys.ts'
  import { setAccountKey } from '#lib/sync/accountKey.ts'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  let recoveryKey = $state('')
  let code = $state('')
  let confirmation = $state('')
  let error = $state('')

  async function replaceSecretCode(wrapped: WrappedKeys) {
    let accountKey: Uint8Array
    try {
      accountKey = await unlockWithRecoveryKey(wrapped, recoveryKey)
    } catch {
      error = 'Cette clé de secours ne correspond pas. Vérifie chaque groupe de caractères.'
      return
    }
    try {
      await storeWrappedKeys(await changeSecretCode(wrapped, accountKey, code))
    } catch {
      error = "Ton nouveau code n'a pas pu être enregistré. Vérifie ta connexion, puis réessaie."
      return
    }
    setAccountKey(accountKey)
    await goto(resolve('/'))
  }

  async function submit(event: SubmitEvent, wrapped: WrappedKeys) {
    event.preventDefault()
    error = secretCodeError(code, confirmation)
    if (!error) await replaceSecretCode(wrapped)
  }
</script>

<svelte:head>
  <title>Code secret oublié · L'État me doit</title>
</svelte:head>

<h1 class="text-5xl sm:text-6xl">Code secret oublié</h1>
{#if data.wrapped}
  {@const wrapped = data.wrapped}
  <p class="mt-4">Ta clé de secours te permet de choisir un nouveau code secret. Tes reçus restent tels quels.</p>
  <form class="mt-6 grid gap-5" onsubmit={(event) => void submit(event, wrapped)}>
    <TextField
      id="recovery-key"
      label="Ta clé de secours"
      autocomplete="off"
      hint="Les tirets, espaces et majuscules ne comptent pas."
      bind:value={recoveryKey}
    />
    <TextField
      id="code"
      label="Ton nouveau code secret"
      type="password"
      autocomplete="off"
      hint={SECRET_CODE_HINT}
      bind:value={code}
    />
    <TextField id="confirmation" label="Retape-le" type="password" autocomplete="off" bind:value={confirmation} />
    <p class="text-sm text-destructive" role="alert">{error}</p>
    <Button type="submit" size="lg">Enregistrer mon nouveau code</Button>
  </form>
{:else}
  <p class="mt-4">Tu n'as pas encore de code secret : choisis-en un.</p>
  <Button class="mt-6" href={resolve('/compte/code-secret')} size="lg">Choisir mon code secret</Button>
{/if}
