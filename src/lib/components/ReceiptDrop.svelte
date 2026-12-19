<script lang="ts">
  import FilePlus from '@lucide/svelte/icons/file-plus-2'
  // Receipts, one or many, dropped or chosen: each file becomes a draft to check. busy: files are being read.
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

<!-- One big dashed zone, a little askew: click anywhere in it to choose files (the camera is offered on a phone), or
     drop them on it. It turns yellow while files are dragged over it. -->
<div
  role="group"
  aria-label="Dépôt de reçus"
  class={[
    'relative grid -rotate-1 justify-items-center gap-3 rounded-[28px_18px_32px_16px/20px_30px_16px_28px] border-3 border-dashed border-foreground p-6 text-center shadow-hard transition-transform',
    'hover:rotate-0 has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-disabled:opacity-50',
    dragging ? 'bg-accent text-accent-foreground' : 'bg-card',
  ]}
  ondragover={(event) => {
    event.preventDefault()
    dragging = true
  }}
  ondragleave={() => (dragging = false)}
  ondrop={drop}
>
  <!-- The native input stays in the page for the keyboard and screen readers; its label covers the whole zone. -->
  <input
    id="receipt-files"
    type="file"
    multiple
    accept="image/*,application/pdf"
    disabled={busy}
    class="sr-only"
    bind:files
    onchange={() => hand(files)}
  />
  <span aria-hidden="true" class="rounded-hand bg-accent p-3 text-accent-foreground"><FilePlus class="size-10" /></span>
  <label
    for="receipt-files"
    class="cursor-pointer font-display text-4xl/none uppercase after:absolute after:inset-0 after:cursor-pointer"
  >
    Ajoute tes reçus
  </label>
  <p class="max-w-sm text-sm">
    Photos, PDF ou captures, autant que tu veux. Chaque fichier devient un brouillon prérempli, que tu vérifies avant de
    l'enregistrer.
    <span class="hidden pointer-fine:inline">Tu peux aussi les glisser ici.</span>
  </p>
</div>
