<script lang="ts">
  // Several receipts at once, dropped or chosen: each file becomes a draft to check. busy: files are being read.
  let { busy, onfiles }: { busy: boolean; onfiles: (files: File[]) => void } = $props()
  let dragging = $state(false)
  let files = $state<FileList>()

  function hand(chosen: FileList | undefined) {
    if (chosen?.length) onfiles([...chosen])
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    dragging = false
    if (!busy) hand(event.dataTransfer?.files)
  }
</script>

<!-- The zone only shows itself while files are dragged over it: the rest of the time it is a plain button. -->
<div
  role="group"
  aria-label="Dépôt de plusieurs reçus"
  class={['grid gap-3 outline-offset-4 outline-primary', dragging && 'bg-accent outline-3 outline-dashed']}
  ondragover={(event) => {
    event.preventDefault()
    dragging = true
  }}
  ondragleave={() => (dragging = false)}
  ondrop={drop}
>
  <!-- The native input stays in the page for the keyboard and screen readers; its label is what is seen, drawn as
  the outline Button (ui/button). -->
  <input
    id="receipt-files"
    type="file"
    multiple
    accept="image/*,application/pdf"
    disabled={busy}
    class="peer sr-only"
    bind:files
    onchange={() => hand(files)}
  />
  <label
    for="receipt-files"
    class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center border-2 border-foreground bg-card px-4 py-2 text-center font-mono text-sm/tight font-bold tracking-wide uppercase select-none hover:bg-accent hover:text-accent-foreground rounded-hand shadow-hard active:translate-1 active:shadow-none peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-disabled:pointer-events-none peer-disabled:opacity-50"
  >
    Plusieurs reçus d'un coup
  </label>
  <p class="text-sm text-muted-foreground">
    <span class="hidden pointer-fine:inline">Ou glisse-les ici.&nbsp;</span>Chaque fichier devient un brouillon
    prérempli, que tu vérifies avant de l'enregistrer.
  </p>
</div>
