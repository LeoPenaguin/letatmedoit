<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.ts'

  // Shown once, when the account keys are created: the recovery key never reaches the server.
  let { recoveryKey, error, onconfirm }: { recoveryKey: string; error: string; onconfirm: () => void } = $props()
  let noted = $state(false)

  function confirm(event: SubmitEvent) {
    event.preventDefault()
    onconfirm()
  }
</script>

<form class="grid gap-5" onsubmit={confirm}>
  <p>
    Si un jour tu oublies ton code secret, cette clé est le seul moyen de retrouver tes reçus. Note-la ou imprime-la, et
    range-la avec tes papiers.
  </p>
  <p
    class="border-2 border-dashed border-foreground bg-accent p-4 text-center font-mono text-lg font-bold tracking-wider wrap-break-word"
    aria-label={`Ta clé de secours : ${recoveryKey.replaceAll('-', ' ')}`}
  >
    {recoveryKey}
  </p>
  <Button type="button" variant="outline" onclick={() => window.print()}>Imprimer</Button>
  <p class="text-sm text-muted-foreground">
    Code secret et clé de secours perdus tous les deux, c'est tes reçus perdus : personne ne peut les déchiffrer à ta
    place, pas même nous. C'est ce qui les protège.
  </p>
  <div class="flex gap-3">
    <input id="noted" type="checkbox" required bind:checked={noted} />
    <label for="noted">J'ai noté ma clé de secours dans un endroit sûr.</label>
  </div>
  <p class="text-sm text-destructive" role="alert">{error}</p>
  <Button type="submit" size="lg" disabled={!noted}>Continuer</Button>
</form>
