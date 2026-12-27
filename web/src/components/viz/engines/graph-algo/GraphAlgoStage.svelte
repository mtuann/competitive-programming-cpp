<script lang="ts">
	/** Draws one graph-algo state: the graph, the panels and the legend. Used by the player and the static frame. */
	import GraphView from '../../kit/GraphView.svelte';
	import Legend from '../../kit/Legend.svelte';
	import type { Lang } from '../../kit/types';
	import Panels from '../../kit/Panels.svelte';
	import { engineLabels } from './labels';
	import type { GraphLayout } from './layout';
	import { tr, type GAState, type GraphInput, type LegendItem } from './types';

	interface Props {
		state: GAState;
		input: GraphInput;
		layout: GraphLayout;
		legend: LegendItem[];
		lang: Lang;
		title?: string;
		/** Label of node 0 (GraphAlgoDef.base). */
		base?: number;
	}
	let { state, input, layout, legend, lang, title, base = 0 }: Props = $props();

	const nodes = $derived(
		Array.from({ length: input.n }, (_, v) => ({ id: v, label: v + base, ...layout.pos[v], sub: state.nodes[v]?.sub, mark: state.nodes[v]?.mark })),
	);
	const edges = $derived(
		input.edges.map((e, i) => ({
			from: e.u,
			to: e.v,
			label: state.edges[i]?.label ?? (input.weighted ? String(e.w) : undefined),
			mark: state.edges[i]?.mark,
			dashed: state.edges[i]?.dashed,
			bend: layout.bends[i],
		})),
	);
	const legendItems = $derived((state.legend ?? legend).map((it) => ({ mark: it.mark, label: tr(it.label, lang) })));
</script>

<div class="ga-wrap"><div class="ga-stage">
	<div class="ga-graph">
		<GraphView
			title={title ?? engineLabels[lang].graph}
			{nodes}
			{edges}
			directed={input.directed}
			width={layout.width}
			height={layout.height}
			radius={layout.radius}
		/>
	</div>
	<div class="ga-side">
		{#if state.panels.length}<Panels panels={state.panels} {lang} />{/if}
		<Legend {lang} items={legendItems} />
	</div>
</div></div>

<style>
	.ga-wrap {
		container: ga-stage / inline-size;
		margin: 0;
	}
	.ga-stage {
		display: grid;
		/* Not wider than the player: on phones the drawing scrolls, the legend wraps. */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		margin: 0;
	}
	.ga-graph {
		width: 100%;
		max-width: 34rem;
		margin-inline: auto;
	}
	.ga-side {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
		margin: 0;
	}
	/* Wide players (full-width pages): graph left, panels right. Phones and the normal content column: stacked. */
	@container ga-stage (min-width: 56rem) {
		.ga-stage {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			align-items: start;
		}
	}
</style>
