<script lang="ts">
	/** Draws one or more binary trees laid out by bst-draw.ts (x = in-order rank, y = depth), with counters and a legend. */
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { Stat } from '../kit/stepper/demo';
	import type { BTree } from './bst-draw';

	interface Panel {
		title: string;
		tree: BTree;
	}
	let { panels, stats = [], legend = [], lang = 'en', width = 560, radius = 17 }: { panels: Panel[]; stats?: Stat[]; legend?: { mark: Mark; label: string }[]; lang?: Lang; width?: number; radius?: number } = $props();
	const used = $derived(new Set<Mark>(panels.flatMap((p) => [...p.tree.nodes.map((x) => x.mark), ...p.tree.edges.map((e) => e.mark)]).filter(Boolean) as Mark[]));
	const shown = $derived(legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	{#each panels as p, i (i)}
		<GraphView nodes={p.tree.nodes} edges={p.tree.edges} directed title={p.title} {width} height={p.tree.height} {radius} />
	{/each}
	<Stats items={stats} />
	{#if shown.length}<Legend {lang} items={shown} />{/if}
</div>
