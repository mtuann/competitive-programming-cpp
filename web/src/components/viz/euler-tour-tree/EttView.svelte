<script lang="ts">
	/** Draws the represented forest and the Euler tours (one strip of tokens per tree), with counters and a legend. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { Stat } from '../kit/stepper/demo';
	import type { BTree } from '../balanced-bsts/bst-draw';
	import type { Strip } from './ett';

	let { tree, treeTitle, treeCaption, strips, stats = [], legend = [], lang = 'en', width = 440, radius = 17 }: { tree: BTree; treeTitle: string; treeCaption: string; strips: Strip[]; stats?: Stat[]; legend?: { mark: Mark; label: string }[]; lang?: Lang; width?: number; radius?: number } = $props();
	const used = $derived(
		new Set<Mark>(
			[...tree.nodes.map((x) => x.mark), ...tree.edges.map((e) => e.mark), ...strips.flatMap((s) => [...Object.values(s.marks), ...s.brackets.map((b) => b.mark)])].filter(Boolean) as Mark[],
		),
	);
	const shown = $derived(legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	<figure class="cpv-kit-figure">
		<GraphView nodes={tree.nodes} edges={tree.edges} title={treeTitle} {width} height={tree.height} {radius} />
		<figcaption>{treeCaption}</figcaption>
	</figure>
	{#each strips as s, i (i)}
		<ArrayStrip values={s.values} subs={s.subs} marks={s.marks} brackets={s.brackets} title={s.title} indexBase={0} minScale={0.8} caption={s.caption} />
	{/each}
	<Stats items={stats} />
	{#if shown.length}<Legend {lang} items={shown} />{/if}
</div>
