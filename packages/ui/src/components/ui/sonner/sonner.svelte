<script lang="ts">
	import { mode } from "mode-watcher";
	import { Toaster as Sonner, type ToasterProps as SonnerProps } from "svelte-sonner";
	import Icon from "#ui/components/icon/Icon.svelte";

	let { ...restProps }: SonnerProps = $props();
</script>

<Sonner
	theme={mode.current}
	class="toaster group"
	style="--normal-bg: var(--color-popover); --normal-text: var(--color-popover-foreground); --normal-border: var(--color-border);"
	toastOptions={{
		classes: {
			toast: "cn-toast",
		},
	}}
	{...restProps}
>
	{#snippet loadingIcon()}
		<Icon name="refresh-bold-duotone" class="size-4 animate-spin" />
	{/snippet}
	{#snippet successIcon()}
		<Icon name="check-circle-bold" class="size-4" />
	{/snippet}
	{#snippet errorIcon()}
		<Icon name="close-circle-bold" class="size-4" />
	{/snippet}
	{#snippet infoIcon()}
		<Icon name="info-circle-bold-duotone" class="size-4" />
	{/snippet}
	{#snippet warningIcon()}
		<Icon name="danger-triangle-bold-duotone" class="size-4" />
	{/snippet}
</Sonner>
