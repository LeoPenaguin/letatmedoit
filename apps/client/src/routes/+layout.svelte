<script lang="ts">
  import '@letatmedoit/ui/theme.css'
  import { Button } from '@letatmedoit/ui/components/ui/button/index.ts'
  import * as Sidebar from '@letatmedoit/ui/components/ui/sidebar/index.ts'
  import { Toaster } from '@letatmedoit/ui/components/ui/sonner/index.ts'
  import { isTauri } from '@tauri-apps/api/core'
  import { ModeWatcher } from 'mode-watcher'
  import { onMount, type Snippet } from 'svelte'
  import { afterNavigate, goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import ChooseFolder from '#lib/components/ChooseFolder.svelte'
  import { dropped } from '#lib/droppedFiles.svelte.ts'
  import { ADD, type Path, SCREENS } from '#lib/navigation.ts'
  import { installMenu } from '#lib/platform/menu.ts'
  import { restoreZoom } from '#lib/platform/zoom.ts'
  import { checkHome, home, openHome } from '#lib/storage/home.svelte.ts'

  let { children }: { children: Snippet } = $props()

  const go = (path: Path) => void goto(resolve(path))
  const isCurrent = (path: Path) => page.url.pathname === resolve(path)

  // Without receipts, the question waits until there is one to keep.
  const asksFolder = $derived(
    home.status === 'old' || home.status === 'missing' || (home.status === 'none' && isCurrent(ADD.path)),
  )

  onMount(() => {
    void openHome()
    if (!isTauri()) return
    void installMenu(go)
    void restoreZoom()
  })

  afterNavigate(() => void checkHome())

  // Without it, the web view would open the dropped file instead of handing it over.
  const ondragover = (event: DragEvent) => {
    event.preventDefault()
  }

  function ondrop(event: DragEvent) {
    event.preventDefault()
    const files = [...(event.dataTransfer?.files ?? [])]
    if (files.length === 0) return
    dropped.files.push(...files)
    go(ADD.path)
  }
</script>

<!-- Follows the Mac's appearance. No head script: nothing is rendered on a server, and the CSP refuses inline scripts. -->
<ModeWatcher disableHeadScriptInjection />

<svelte:window onfocus={checkHome} {ondragover} {ondrop} />

<!-- Ten seconds: long enough to read a message, or to reach its « Annuler » with the keyboard. -->
<Toaster duration={10_000} containerAriaLabel="Messages" />

<!-- Below 640 px, which is what enlarged text gives, the sidebar goes above the screen instead of squeezing it. -->
<Sidebar.Provider class="max-sm:flex-col">
  <!-- Stays in place while the page scrolls under the window buttons. -->
  <div data-tauri-drag-region class="bg-sidebar sticky top-0 z-10 h-7 shrink-0 sm:hidden"></div>
  <Sidebar.Root
    collapsible="none"
    class="h-dvh shrink-0 max-sm:h-auto max-sm:w-full"
    role="navigation"
    aria-label="Navigation principale"
  >
    <!-- The window buttons sit over this strip, which also moves the window. -->
    <div data-tauri-drag-region class="h-13 shrink-0 max-sm:hidden"></div>
    <Sidebar.Header>
      <Button size="lg" href={resolve(ADD.path)} aria-current={isCurrent(ADD.path) ? 'page' : undefined}>
        {ADD.label}
      </Button>
    </Sidebar.Header>
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.Menu>
          {#each SCREENS as screen (screen.path)}
            <Sidebar.MenuItem>
              <Sidebar.MenuButton isActive={isCurrent(screen.path)}>
                {#snippet child({ props })}
                  <a href={resolve(screen.path)} aria-current={isCurrent(screen.path) ? 'page' : undefined} {...props}>
                    {screen.label}
                  </a>
                {/snippet}
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          {/each}
        </Sidebar.Menu>
      </Sidebar.Group>
    </Sidebar.Content>
    <Sidebar.Footer>
      <p class="text-muted-foreground p-2">Tu peux glisser tes reçus n'importe où dans la fenêtre.</p>
    </Sidebar.Footer>
  </Sidebar.Root>
  <Sidebar.Inset class="h-dvh overflow-y-auto max-sm:h-auto max-sm:overflow-visible">
    <div data-tauri-drag-region class="h-13 shrink-0 max-sm:hidden"></div>
    <div class="mx-auto w-full max-w-3xl px-8 pb-8 max-sm:px-4 max-sm:pt-4">
      {#if asksFolder}
        <ChooseFolder />
      {:else if home.status !== 'loading'}
        {@render children()}
      {/if}
    </div>
  </Sidebar.Inset>
</Sidebar.Provider>
