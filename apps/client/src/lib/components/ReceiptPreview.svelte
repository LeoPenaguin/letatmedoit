<script lang="ts">
  import { previewPdf } from '#lib/reader/readReceipt.ts'

  let { bytes, extension }: { bytes: Uint8Array; extension: string } = $props()

  let url = $state('')
  let failed = $state(false)

  $effect(() => {
    let current = ''
    let cancelled = false
    const picture = extension === 'pdf' ? previewPdf(bytes) : Promise.resolve(new Blob([bytes.slice()]))
    picture
      .then((blob) => {
        if (cancelled || !blob) return
        current = URL.createObjectURL(blob)
        url = current
      })
      .catch(() => {
        failed = true
      })
    return () => {
      cancelled = true
      if (current) URL.revokeObjectURL(current)
    }
  })
</script>

{#if url}
  <img src={url} alt="Le reçu" class="border-border w-full rounded-lg border" />
{:else if failed}
  <p class="text-muted-foreground">L'aperçu n'a pas pu s'afficher. Le fichier est gardé tel quel.</p>
{:else}
  <p class="text-muted-foreground" aria-live="polite">Ouverture du reçu…</p>
{/if}
