<script lang="ts">
  import { Input } from '#lib/components/ui/input/index.ts'
  import { Label } from '#lib/components/ui/label/index.ts'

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

<div
  role="group"
  aria-label="Dépôt de plusieurs reçus"
  class="grid gap-3 border-2 border-dashed border-foreground bg-card p-4"
  class:border-primary={dragging}
  class:bg-accent={dragging}
  ondragover={(event) => {
    event.preventDefault()
    dragging = true
  }}
  ondragleave={() => (dragging = false)}
  ondrop={drop}
>
  <Label for="receipt-files">Plusieurs reçus d'un coup ?</Label>
  <p class="text-sm text-muted-foreground">
    <span class="hidden pointer-fine:block">Glisse-les tous ici, ou choisis-les. </span>Chaque fichier devient un
    brouillon, prérempli avec ce que j'ai lu : tu le vérifies, puis tu l'enregistres.
  </p>
  <Input
    id="receipt-files"
    type="file"
    multiple
    accept="image/*,application/pdf"
    disabled={busy}
    bind:files
    onchange={() => hand(files)}
  />
</div>
