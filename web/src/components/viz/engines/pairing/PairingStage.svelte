<script lang="ts">
	/** Draws one pairing state: two columns of vertices with the step's edges, the panels and the legend. */
	import GraphView from '../../kit/GraphView.svelte';
	import Legend from '../../kit/Legend.svelte';
	import Panels from '../../kit/Panels.svelte';
	import type { Lang } from '../../kit/types';
	import { columnLayout, tr, type LegendItem, type LText, type PairState } from './types';

	interface Props {
		state: PairState;
		legend: LegendItem[];
		lang: Lang;
		sides: [LText, LText];
		title?: string;
		leftLabel?: (i: number) => string;
		rightLabel?: (j: number) => string;
	}
	let { state, legend, lang, sides, title, leftLabel = (i) => `${i}`, rightLabel = (j) => `${j}′` }: Props = $props();

	const lay = $derived(columnLayout(state.nl, state.nr));
	const nodes = $derived([
		...state.left.map((x, k) => ({ id: `L${k + 1}`, label: leftLabel(k + 1), ...lay.left[k], sub: x.sub, mark: x.mark })),
		...state.right.map((x, k) => ({ id: `R${k + 1}`, label: rightLabel(k + 1), ...lay.right[k], sub: x.sub, mark: x.mark })),
	]);
	const edges = $derived(state.edges.map((e) => ({ from: `L${e.u}`, to: `R${e.v}`, mark: e.mark, dashed: e.dashed, label: e.label })));
	const legendItems = $derived((state.legend ?? legend).map((it) => ({ mark: it.mark, label: tr(it.label, lang) })));
</script>

<div class="pr-wrap"><div class="pr-stage">
	<div class="pr-graph">
		<div class="pr-sides" aria-hidden="true"><span>{tr(sides[0], lang)}</span><span>{tr(sides[1], lang)}</span></div>
		<GraphView {title} {nodes} {edges} width={lay.width} height={lay.height} radius={lay.radius} />
	</div>
	<div class="pr-side">
		{#if state.panels.length}<Panels panels={state.panels} {lang} />{/if}
		<Legend {lang} items={legendItems} />
	</div>
</div></div>

<style>
	.pr-wrap {
		container: pr-stage / inline-size;
		margin: 0;
	}
	.pr-stage {
		display: grid;
		gap: 1rem;
		margin: 0;
	}
	.pr-graph {
		width: 100%;
		max-width: 22rem;
		margin-inline: auto;
	}
	.pr-sides {
		display: flex;
		justify-content: space-between;
		font-size: var(--sl-text-xs, 0.8rem);
		color: var(--sl-color-gray-3, #666);
		padding-inline: 0.2rem;
		margin: 0;
	}
	.pr-side {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
		margin: 0;
	}
	@container pr-stage (min-width: 48rem) {
		.pr-stage {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			align-items: start;
		}
	}
</style>
