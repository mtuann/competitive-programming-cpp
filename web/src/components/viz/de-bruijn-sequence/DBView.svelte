<script lang="ts">
	/** One state of the de Bruijn run: the graph, the stack and cycle_bits (and the answer at the end). Pure render. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import type { Lang } from '../kit/types';
	import DBGraph from './DBGraph.svelte';
	import { bits, type DBState } from './debruijn';
	import { VIEW_TEXT } from './view';

	let { state: s, lang = 'en' }: { state: DBState; lang?: Lang } = $props();
	const t = $derived(VIEW_TEXT[lang]);
	const top = $derived(s.stack.length - 1);
</script>

<div class="db">
	<DBGraph n={s.n} edges={s.edges} nodeMarks={s.nodeMarks} subs={s.left.map((x) => `left=${x}`)} title={t.graph(s.n)} />
	<ArrayStrip
		title={t.stack}
		values={s.stack.map((e) => bits(e.u, s.n - 1))}
		subs={s.stack.map((e) => (e.bit < 0 ? '−1' : String(e.bit)))}
		marks={Object.fromEntries(s.stack.map((_, i) => [i, i === top ? 'active' : 'candidate']))}
		indexBase={null}
		empty="∅"
		cellWidth={s.n === 4 ? 34 : 40}
	/>
	{#if s.seq}
		<ArrayStrip title={t.seq} values={s.seq.split('')} marks={Object.fromEntries(s.seq.split('').map((_, i) => [i, i < s.n - 1 ? 'candidate' : 'done']))} indexBase={0} cellWidth={s.n === 4 ? 24 : 32} />
	{:else}
		<ArrayStrip title={t.bits} values={s.cycleBits} marks={Object.fromEntries(s.cycleBits.map((_, i) => [i, 'done']))} indexBase={null} empty="∅" cellWidth={32} />
	{/if}
</div>

<style>
	.db {
		display: grid;
		gap: 0.8rem;
		margin: 0;
	}
	.db > :global(*) {
		margin: 0;
	}
</style>
