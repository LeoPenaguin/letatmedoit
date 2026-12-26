<script lang="ts">
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { toast } from 'svelte-sonner'

  // name: what VoiceOver reads. done: what is said once copied.
  let { text, name, done }: { text: string; name: string; done: string } = $props()

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      toast(done)
    } catch {
      toast('La copie a échoué. Sélectionnez le texte et copiez-le à la main.')
    }
  }
</script>

<Button size="row" variant="outline" class="shrink-0" aria-label={name} onclick={copy}>Copier</Button>
