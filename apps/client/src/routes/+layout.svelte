<script lang="ts">
  import '../theme.css'
  import * as Sidebar from '@letatmedoit/ui/components/ui/sidebar/index.ts'
  import { Toaster } from '@letatmedoit/ui/components/ui/sonner/index.ts'
  import { isTauri } from '@tauri-apps/api/core'
  import { onMount, type Snippet } from 'svelte'
  import { afterNavigate, goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import Columns from '#lib/components/Columns.svelte'
  import CheckList from '#lib/components/CheckList.svelte'
  import ChooseFolder from '#lib/components/ChooseFolder.svelte'
  import DonationList from '#lib/components/DonationList.svelte'
  import DuplicateDialog from '#lib/components/DuplicateDialog.svelte'
  import Navigation from '#lib/components/Navigation.svelte'
  import { donations, refresh } from '#lib/donations.svelte.ts'
  import type { Path } from '#lib/navigation.ts'
  import { addFiles, readWaiting, reading } from '#lib/reading.svelte.ts'
  import { installMenu } from '#lib/platform/menu.ts'
  import { restoreZoom } from '#lib/platform/zoom.ts'
  import { checkHome, home, openHome } from '#lib/storage/home.svelte.ts'

  let { children }: { children: Snippet } = $props()

  const go = (path: Path) => void goto(resolve(path))
  const isCurrent = (path: Path) => page.url.pathname === resolve(path)

  // Without receipts, the question waits until there is one to keep.
  const asksFolder = $derived(
    home.status === 'old' ||
      home.status === 'missing' ||
      (home.status === 'none' && (reading.queue.length > 0 || reading.byHand)),
  )

  const isUnder = (path: Path) => isCurrent(path) || page.url.pathname.startsWith(`${resolve(path)}/`)
  const isList = $derived(isCurrent('/donations') || isCurrent('/check'))
  // The donations beside everything, except the first launch and the settings; the receipts that wait while checking.
  const List = $derived.by(() => {
    if (asksFolder || isCurrent('/settings')) return undefined
    if (isUnder('/check')) return CheckList
    return isList || donations.years.length > 0 ? DonationList : undefined
  })

  // Read again when the folder changes, on each screen, and on the way back to the window: the files are the person's.
  $effect(() => {
    if (home.status === 'ready' || home.status === 'none') void refresh()
  })

  // Files given before there was a folder.
  $effect(() => {
    if (home.status === 'ready') void readWaiting()
  })

  async function lookAgain() {
    await checkHome()
    if (home.status === 'ready') await refresh()
  }

  onMount(() => {
    void openHome()
    if (!isTauri()) return
    void installMenu(go)
    void restoreZoom()
  })

  let detail: HTMLElement | undefined = $state()

  afterNavigate(() => {
    // The sheet stays from one screen to the next: without this, a new one would open already scrolled.
    detail?.scrollTo(0, 0)
    void lookAgain()
  })

  // Without it, the web view would open the dropped file instead of handing it over.
  const ondragover = (event: DragEvent) => {
    event.preventDefault()
  }

  function ondrop(event: DragEvent) {
    event.preventDefault()
    addFiles(event.dataTransfer?.files ?? [])
  }
</script>

<svelte:window onfocus={lookAgain} {ondragover} {ondrop} />

<!-- Ten seconds: long enough to read a message, or to reach its « Annuler » with the keyboard. -->
<Toaster theme="light" duration={10_000} containerAriaLabel="Messages" />
<DuplicateDialog />

{#snippet menu()}<Navigation />{/snippet}

{#snippet list()}<List isScreen={isList} class="h-full" />{/snippet}

{#snippet screen()}
  <div bind:this={detail} class="flex h-full flex-col overflow-y-auto max-sm:overflow-visible">
    {#if asksFolder}
      <ChooseFolder />
    {:else if home.status !== 'loading'}
      {@render children()}
    {/if}
  </div>
{/snippet}

<!-- The white sheet, laid on the gradient. -->
{#snippet sheet()}
  <main
    class="bg-background text-foreground shadow-sheet m-2.5 ml-0 flex min-w-0 flex-1 overflow-hidden rounded-xl max-sm:mx-2.5 max-sm:mt-2"
  >
    <!-- Below 1000 px there is room for one of them: the list on its own screen, the detail on the others. -->
    <Columns
      name="list"
      label="Largeur de la liste"
      sizes={{ min: 320, usual: 344, max: 560 }}
      first={List && list}
      second={screen}
      firstClass={isList ? 'max-lg:flex-1!' : 'max-lg:hidden'}
      secondClass={isList ? 'max-lg:hidden' : 'max-lg:flex-1!'}
      handleClass="max-lg:hidden"
    />
  </main>
{/snippet}

<!-- Below 700 px, which is what enlarged text gives, the menu goes above the sheet and the page scrolls as a whole. -->
<Sidebar.Provider
  style="--sidebar-width: 100%"
  class="bg-window text-ink h-dvh max-sm:h-auto max-sm:min-h-dvh max-sm:flex-col"
>
  <!-- Stays in place while the page scrolls under the window buttons. -->
  <div data-tauri-drag-region class="sticky top-0 z-10 h-9 shrink-0 bg-(--window-from) sm:hidden"></div>
  <Columns
    name="menu"
    label="Largeur du menu"
    sizes={{ min: 196, usual: 204, max: 320 }}
    first={menu}
    second={sheet}
    secondClass="flex overflow-visible! max-sm:flex-1!"
    handleClass="bg-transparent max-sm:hidden"
  />
</Sidebar.Provider>
