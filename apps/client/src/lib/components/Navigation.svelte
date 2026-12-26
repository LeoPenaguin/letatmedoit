<script lang="ts">
  import * as Sidebar from '@letatmedoit/ui/components/ui/sidebar/index.ts'
  import InboxIcon from '@lucide/svelte/icons/inbox'
  import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard'
  import LockIcon from '@lucide/svelte/icons/lock'
  import ReceiptTextIcon from '@lucide/svelte/icons/receipt-text'
  import SettingsIcon from '@lucide/svelte/icons/settings'
  import type { Component } from 'svelte'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import icon from '../../../src-tauri/icons/128x128.png'
  import { donations } from '#lib/donations.svelte.ts'
  import { type Path, SCREENS, SETTINGS } from '#lib/navigation.ts'

  const ICONS = { '/': LayoutDashboardIcon, '/donations': ReceiptTextIcon, '/check': InboxIcon } as const

  const kept = $derived(donations.years.reduce((total, { receipts }) => total + receipts.length, 0))
  const counts = $derived<Partial<Record<Path, number>>>({ '/donations': kept, '/check': donations.drafts.length })
  // Nothing to check: no entry for it.
  const screens = $derived(SCREENS.filter(({ path }) => path !== '/check' || donations.drafts.length > 0))

  const isCurrent = (path: Path) => {
    const { pathname } = page.url
    return pathname === resolve(path) || (path !== '/' && pathname.startsWith(`${resolve(path)}/`))
  }
</script>

{#snippet entry(path: Path, label: string, Icon: Component, count?: number)}
  <Sidebar.MenuItem>
    <Sidebar.MenuButton
      isActive={isCurrent(path)}
      class="gap-2.25 rounded-sm px-2.25 data-active:font-semibold [&_svg]:size-4.25"
    >
      {#snippet child({ props })}
        <a href={resolve(path)} aria-current={isCurrent(path) ? 'page' : undefined} {...props}>
          <Icon strokeWidth={1.75} aria-hidden="true" />
          <span class="flex-1">{label}</span>
          {#if count}
            <span class="text-xs font-normal">{count}</span>
          {/if}
        </a>
      {/snippet}
    </Sidebar.MenuButton>
  </Sidebar.MenuItem>
{/snippet}

<Sidebar.Root collapsible="none" class="shrink-0 max-sm:h-auto max-sm:w-full" role="navigation" aria-label="Menu">
  <!-- The window buttons sit over this strip, which also moves the window. -->
  <div data-tauri-drag-region class="h-13 shrink-0 max-sm:hidden"></div>
  <Sidebar.Header class="flex-row items-center gap-2.25 px-4.75 pt-0.5 pb-3.5 font-semibold max-sm:pb-1">
    <!-- The app's own icon, the same as in the Dock; decorative, the name follows. -->
    <img src={icon} width="28" height="28" alt="" class="-ml-0.5 shrink-0" />
    L'État me doit
  </Sidebar.Header>
  <Sidebar.Content class="px-2.5">
    <Sidebar.Menu class="flex-1 gap-0.5 max-sm:flex-row max-sm:flex-wrap max-sm:*:w-auto">
      {#each screens as { path, label } (path)}
        {@render entry(path, label, ICONS[path], counts[path])}
      {/each}
      <li class="flex-1 max-sm:hidden"></li>
      {@render entry(SETTINGS.path, SETTINGS.label, SettingsIcon)}
    </Sidebar.Menu>
  </Sidebar.Content>
  <Sidebar.Footer
    class="border-sidebar-border mx-2.5 flex-row gap-2.25 border-t px-2.25 pt-2.5 pb-3 text-xs max-sm:hidden"
  >
    <LockIcon class="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
    L'appli n'envoie rien
  </Sidebar.Footer>
</Sidebar.Root>
