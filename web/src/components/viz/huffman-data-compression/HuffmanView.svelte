<script lang="ts">
	/** Draws one HuffFrame: the forest of the heap's trees, the heap in pop order and the counters. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { HuffFrame } from './huffman';

	let { frame, lang = 'en' }: { frame: HuffFrame; lang?: Lang } = $props();
	const T = { en: { cost: 'cost', trees: 'trees', weighted: 'Σ w·len' }, vi: { cost: 'cost', trees: 'số cây', weighted: 'Σ w·len' } } as const;
	const t = $derived(T[lang]);
	const heapMarks = $derived(Object.fromEntries(frame.heap.map((h, i) => [i, h.mark as Mark | undefined])));
	const stats = $derived([
		{ label: t.cost, value: frame.stats.cost },
		{ label: t.trees, value: frame.stats.trees },
		...(frame.stats.weighted !== undefined ? [{ label: t.weighted, value: frame.stats.weighted, mark: 'done' as Mark }] : []),
	]);
</script>

<div class="cpv-stack">
	<TreeView nodes={frame.nodes} title={frame.titles.forest} nodeWidth={frame.nodes.some((x) => (x.sub ?? '').length > 5) ? 62 : 46} slotGap={6} levelHeight={62} minScale={0.7} />
	<ArrayStrip values={frame.heap.map((h) => h.weight)} subs={frame.heap.map((h) => h.name)} marks={heapMarks} title={frame.titles.heap} indexBase={null} minScale={0.8} empty="—" />
	<Stats items={stats} />
	<Legend {lang} items={frame.legend} />
</div>
