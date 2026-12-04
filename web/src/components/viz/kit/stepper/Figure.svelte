<script lang="ts">
	/**
	 * The static frame of every engine: drawing + optional legend + caption, no client JS.
	 * Engines' *Figure / *Frame components render inside it; pages use those WITHOUT `client:`.
	 */
	import type { Snippet } from 'svelte';
	import Legend from '../Legend.svelte';
	import type { Mark } from '../marks';
	import type { Lang } from '../types';

	interface Props {
		lang?: Lang;
		legend?: (Mark | { mark: Mark; label: string })[];
		caption?: string;
		children: Snippet;
	}
	let { lang = 'en', legend = [], caption, children }: Props = $props();
</script>

<figure class="cpv-figure">
	<div class="pic cpv-scroll">{@render children()}</div>
	{#if legend.length}<Legend {lang} items={legend} />{/if}
	{#if caption}<figcaption>{caption}</figcaption>{/if}
</figure>

<style>
	.cpv-figure {
		display: grid;
		gap: 0.75rem;
		margin-block: 1.5rem;
		padding: 1rem;
		border: 1px solid var(--cp-viz-border);
		border-radius: var(--cp-radius);
		background: var(--cp-viz-bg);
		min-width: 0;
	}
	.pic {
		overflow-x: auto;
		margin: 0;
		min-width: 0;
	}
	.pic > :global(*) {
		margin: 0;
	}
	figcaption {
		margin: 0;
		padding: 0.5rem 0.8rem;
		border-left: 3px solid var(--cp-viz-active);
		background: color-mix(in srgb, var(--cp-viz-active) 10%, transparent);
		border-radius: 0 0.4rem 0.4rem 0;
		font-size: var(--sl-text-sm);
		line-height: 1.5;
	}
</style>
