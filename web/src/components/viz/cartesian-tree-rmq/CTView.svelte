<script lang="ts">
	/** Draws one state of the Cartesian tree build: the array, the stack (right spine) and the tree so far. Pure render. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import type { Lang } from '../kit/types';
	import { treeGraph, viewText, type CTState } from './cartesian-tree';

	let { state: s, lang = 'en' }: { state: CTState; lang?: Lang } = $props();
	const t = $derived(viewText[lang]);
	const arrMarks = $derived(Object.fromEntries(Object.entries(s.marks).map(([v, m]) => [Number(v) - 1, m])));
	const stMarks = $derived(Object.fromEntries(s.st.map((v, k) => [k, s.marks[v]])));
	const g = $derived(treeGraph(s.a, s.par, { nodes: s.inserted, marks: s.marks, maxDepth: s.maxDepth }));
	const pointers = $derived(s.i >= 1 && s.i <= s.a.length ? [{ at: s.i - 1, label: 'i', mark: 'active' as const }] : []);
</script>

<div class="ct">
	<ArrayStrip title={t.a} values={s.a} indexBase={1} marks={arrMarks} {pointers} />
	<ArrayStrip title={t.st} values={s.st.map((v) => s.a[v - 1])} subs={s.st.map((v) => `#${v}`)} marks={stMarks} indexBase={null} empty={t.empty} />
	{#if g.nodes.length}
		<GraphView title={t.tree} nodes={g.nodes} edges={g.edges} width={g.width} height={g.height} radius={17} />
	{/if}
</div>

<style>
	.ct {
		display: grid;
		gap: 0.8rem;
		margin: 0;
	}
	.ct > :global(*) {
		margin: 0;
	}
</style>
