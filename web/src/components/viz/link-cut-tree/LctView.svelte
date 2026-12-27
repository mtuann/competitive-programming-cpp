<script lang="ts">
	/** Draws the represented tree (undirected) and the splay trees with path-parent arrows, with counters and a legend. */
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { Stat } from '../kit/stepper/demo';
	import type { Panel } from './lct';

	let { panels, stats = [], legend = [], lang = 'en', width = 520, radius = 17 }: { panels: Panel[]; stats?: Stat[]; legend?: { mark: Mark; label: string }[]; lang?: Lang; width?: number; radius?: number } = $props();
	const used = $derived(new Set<Mark>(panels.flatMap((p) => [...p.tree.nodes.map((x) => x.mark), ...p.tree.edges.map((e) => e.mark)]).filter(Boolean) as Mark[]));
	const shown = $derived(legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	{#each panels as p, i (i)}
		<figure class="cpv-kit-figure">
			<GraphView nodes={p.tree.nodes} edges={p.tree.edges} directed={i > 0} title={p.title} {width} height={p.tree.height} {radius} />
			<figcaption>{p.caption}</figcaption>
		</figure>
	{/each}
	<Stats items={stats} />
	{#if shown.length}<Legend {lang} items={shown} />{/if}
</div>
