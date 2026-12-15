<script lang="ts">
	import { cn, type WithElementRef } from "#lib/utils.js";
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";

	type InputType = Exclude<HTMLInputTypeAttribute, "file">;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, "type"> &
			({ type: "file"; files?: FileList | null } | { type?: InputType; files?: undefined })
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		"data-slot": dataSlot = "input",
		...restProps
	}: Props = $props();
</script>

{#if type === "file"}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"rounded-none border-2 border-foreground bg-card font-mono text-base transition-[box-shadow,border-color] w-full min-w-0 outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:shadow-[4px_4px_0_0_var(--accent)] aria-invalid:border-destructive aria-invalid:shadow-[4px_4px_0_0_var(--destructive)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 px-2 py-2 file:mr-3 file:inline-flex file:min-h-10 file:cursor-pointer file:border-2 file:border-foreground file:bg-accent file:px-3 file:font-mono file:text-xs file:font-extrabold file:text-accent-foreground file:uppercase",
			className
		)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	/>
{:else}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"rounded-none border-2 border-foreground bg-card font-mono text-base transition-[box-shadow,border-color] w-full min-w-0 outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:shadow-[4px_4px_0_0_var(--accent)] aria-invalid:border-destructive aria-invalid:shadow-[4px_4px_0_0_var(--destructive)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 h-12 px-3 py-1",
			className
		)}
		{type}
		bind:value
		{...restProps}
	/>
{/if}
