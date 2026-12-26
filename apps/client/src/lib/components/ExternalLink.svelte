<script lang="ts">
  import Icon from '@letatmedoit/ui/components/icon/Icon.svelte'
  import { Button, type ButtonProps } from '@letatmedoit/ui/components/ui/button/index.ts'
  import { toast } from 'svelte-sonner'
  import { openLink } from '#lib/platform/openLink.ts'

  // Opens in the browser of the Mac, never in the app.
  let { url, label, ...rest }: { url: string; label: string } & Omit<ButtonProps, 'children' | 'onclick'> = $props()

  async function open() {
    try {
      await openLink(url)
    } catch (error) {
      toast(`La page n'a pas pu s'ouvrir : ${String(error)}`)
    }
  }
</script>

<Button size="row" variant="outline" {...rest} onclick={open}>
  <Icon name="square-arrow-right-up-bold-duotone" />{label}
</Button>
