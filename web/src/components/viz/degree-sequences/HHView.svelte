<script lang="ts">
	/** Draws one Havel-Hakimi state: the graph built so far (circle layout) and the priority queue. Pure render. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import { circleLayout } from '../kit/layout';
	import type { Lang } from '../kit/types';
	import type { HHState } from './havel-hakimi';
	import { VIEW_TEXT } from './view';

	let { state: s, lang = 'en' }: { state: HHState; lang?: Lang } = $props();
	const t = $derived(VIEW_TEXT[lang]);
	const pos = $derived(circleLayout(s.n));
	const nodes = $derived(Array.from({ length: s.n }, (_, v) => ({ id: v, label: v + 1, ...pos[v], sub: `r=${s.rem[v]}`, mark: s.nodeMarks[v] })));
	const edges = $derived(s.edges.map(([u, v], i) => ({ from: u, to: v, mark: s.edgeMarks[i] })));
	const pqMarks = $derived(Object.fromEntries(s.pq.map((p, i) => [i, p.mark]).filter(([, m]) => m)));
</script>

<div class="hh">
	<ArrayStrip title={t.req} values={s.d} indexBase={1} />
	<GraphView title={t.graph} {nodes} {edges} width={360} height={300} radius={18} />
	<ArrayStrip title={t.pq} values={s.pq.map((p) => p.deg)} subs={s.pq.map((p) => `v${p.v + 1}`)} marks={pqMarks} indexBase={null} empty="∅" />
</div>

<style>
	.hh {
		display: grid;
		gap: 0.8rem;
		margin: 0;
	}
	.hh > :global(*) {
		margin: 0;
	}
</style>
