<script lang="ts">
	/** Draws one tree-ops state: the rooted tree (with dashed jump arrows), the panels and the legend. */
	import TreeView from '../../kit/TreeView.svelte';
	import Legend from '../../kit/Legend.svelte';
	import type { Lang } from '../../kit/types';
	import Panels from '../../kit/Panels.svelte';
	import { engineLabels } from '../graph-algo/labels';
	import { tr, type LegendItem, type TOState, type TreeInput } from './types';

	interface Props {
		state: TOState;
		input: TreeInput;
		legend: LegendItem[];
		lang: Lang;
		title?: string;
		/** Label of node 0 (TreeOpsDef.base). */
		base?: number;
	}
	let { state, input, legend, lang, title, base = 0 }: Props = $props();

	const nodes = $derived(
		Array.from({ length: input.n }, (_, v) => ({
			id: v,
			parent: input.parent[v] < 0 ? null : input.parent[v],
			label: v + base,
			sub: state.nodes[v]?.sub,
			badge: state.nodes[v]?.badge,
			mark: state.nodes[v]?.mark,
			edgeMark: state.nodes[v]?.edgeMark,
		})),
	);
	const legendItems = $derived((state.legend ?? legend).map((it) => ({ mark: it.mark, label: tr(it.label, lang) })));
</script>

<div class="to-wrap">
	<div class="to-stage">
		<div class="to-tree">
			<TreeView title={title ?? engineLabels[lang].tree} {nodes} extraEdges={state.extra ?? []} />
		</div>
		<div class="to-side">
			{#if state.panels.length}<Panels panels={state.panels} {lang} />{/if}
			<Legend {lang} items={legendItems} />
		</div>
	</div>
</div>

<style>
	.to-wrap {
		container: to-stage / inline-size;
		margin: 0;
	}
	.to-stage {
		display: grid;
		gap: 1rem;
		margin: 0;
	}
	.to-tree {
		width: 100%;
		max-width: 36rem;
		margin-inline: auto;
	}
	.to-side {
		display: grid;
		gap: 0.8rem;
		min-width: 0;
		margin: 0;
	}
	@container to-stage (min-width: 56rem) {
		.to-stage {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			align-items: start;
		}
	}
</style>
