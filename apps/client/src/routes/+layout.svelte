<script lang="ts">
  import '@letatmedoit/ui/theme.css'
  import { ModeWatcher } from 'mode-watcher'
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<!-- Follows the Mac's appearance. No head script: nothing is rendered on a server, and the CSP refuses inline scripts. -->
<ModeWatcher disableHeadScriptInjection />

{@render children()}
