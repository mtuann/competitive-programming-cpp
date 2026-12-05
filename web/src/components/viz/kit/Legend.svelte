<script lang="ts">
	import { markLabels, type Mark } from './marks';

	interface Props {
		lang: 'en' | 'vi';
		/** Marks to explain, in order; optional label overrides. */
		items: (Mark | { mark: Mark; label: string })[];
	}
	let { lang, items }: Props = $props();
	const rows = $derived(items.map((it) => (typeof it === 'string' ? { mark: it, label: markLabels[lang][it] } : it)));
</script>

<ul class="legend">
	{#each rows as row (row.mark + row.label)}
		<li>
			<svg width="14" height="14" aria-hidden="true"><g data-mark={row.mark}><rect class="cpv-shape" x="1" y="1" width="12" height="12" rx="3" style="filter:none" /></g></svg>
			{row.label}
		</li>
	{/each}
</ul>

<style>
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.9rem;
		list-style: none;
		padding: 0;
		margin: 0.25rem 0 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.legend li {
		display: inline-flex;
		align-items: flex-start;
		line-height: 1.35;
		gap: 0.35rem;
		margin: 0;
	}
	.legend svg {
		flex: none;
		/* all four sides: a page-level rule gave the swatch a 20px bottom margin on phones (one item per tall line) */
		margin: 0.1em 0 0;
	}
	/* Phones: a compact wrapped block, so the legend does not push the transport row further down. */
	@media (max-width: 600px) {
		.legend {
			gap: 0.15rem 0.75rem;
		}
		.legend li {
			line-height: 1.3;
		}
	}
</style>
