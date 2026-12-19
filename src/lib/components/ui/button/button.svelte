<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";
	import { cn, type WithElementRef } from "#lib/utils.js";
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";

	// Square boxes of the form with a hard shadow, the mark of what can be clicked: they sink into it when pressed. ghost
	// and link read as blue links, never as plain text. The large size is the poster call to action.
	export const buttonVariants = tv({
		base: "aria-invalid:border-destructive border-2 text-center font-mono leading-tight font-bold tracking-wide uppercase transition-[translate,box-shadow,background-color,color] duration-100 [&_svg:not([class*='size-'])]:size-4 group/button inline-flex shrink-0 items-center justify-center select-none disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
		variants: {
			variant: {
				default: "border-primary bg-primary text-primary-foreground hover:border-foreground hover:bg-foreground",
				outline: "border-foreground bg-card text-foreground hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent",
				secondary: "border-foreground bg-secondary text-secondary-foreground hover:bg-foreground hover:text-background",
				ghost: "border-transparent text-primary underline underline-offset-4 hover:bg-accent hover:text-accent-foreground",
				destructive: "border-destructive bg-destructive text-white hover:border-foreground hover:bg-foreground",
				link: "border-transparent text-primary underline underline-offset-4 hover:bg-accent hover:text-accent-foreground",
			},
			size: {
				default: "min-h-12 gap-2 px-4 py-2 text-sm",
				xs: "min-h-7 gap-1 px-2 py-0.5 text-xs [&_svg:not([class*='size-'])]:size-3",
				sm: "min-h-10 gap-1.5 px-3 py-1 text-xs",
				lg: "min-h-14 gap-2 rounded-hand px-6 py-2 font-display text-2xl font-normal tracking-normal shadow-pop active:translate-x-[5px] active:translate-y-[5px] active:shadow-none",
				icon: "size-12",
				"icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3",
				"icon-sm": "size-10",
				"icon-lg": "size-14",
			},
		},
		// The hard shadow of what can be clicked; the large size has its own, in yellow.
		compoundVariants: [
			{
				variant: ["default", "outline", "secondary", "destructive"],
				size: ["default", "xs", "sm", "icon", "icon-xs", "icon-sm", "icon-lg"],
				class: "rounded-hand shadow-hard active:translate-x-1 active:translate-y-1 active:shadow-none",
			},
		],
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>["variant"];
	export type ButtonSize = VariantProps<typeof buttonVariants>["size"];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = "default",
		size = "default",
		ref = $bindable(null),
		href = undefined,
		type = "button",
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? "link" : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
