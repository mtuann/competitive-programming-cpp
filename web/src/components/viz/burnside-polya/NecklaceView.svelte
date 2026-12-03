<script lang="ts">
	/** Draws one Burnside state: the beads with the arrows of the current rotation, and the fix(r) strip. Pure render. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import { circleLayout } from '../kit/layout';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import { beadMarks, VIEW_TEXT, type BurnsideState } from './burnside';

	let { state: s, lang = 'en' }: { state: BurnsideState; lang?: Lang } = $props();
	const t = $derived(VIEW_TEXT[lang]);
	const pos = $derived(circleLayout(s.n));
	const marks = $derived(beadMarks(s));
	const letter = (c: number | null) => (c === null ? undefined : String.fromCharCode(64 + c));
	const nodes = $derived(Array.from({ length: s.n }, (_, v) => ({ id: v, label: v, ...pos[v], sub: letter(s.cycleOf[v]), mark: marks[v] })));
	const edges = $derived(
		s.r === null || s.r === 0 || s.done
			? []
			: s.perm.map((to, v) => ({ from: v, to, mark: s.cycleOf[v] === null ? ('muted' as Mark) : marks[v] })),
	);
	const fixMarks = $derived(
		Object.fromEntries(
			s.fix.map((f, r): [number, Mark | undefined] => [r, s.done ? 'done' : r === s.r ? 'active' : f !== null ? 'visited' : undefined]),
		) as Record<number, Mark | undefined>,
	);
</script>

<div class="bn">
	<GraphView title={t.beads(s.r)} {nodes} {edges} directed autoBend width={300} height={260} radius={17} />
	<ArrayStrip title={`${t.fix}; sum = ${s.sum}`} values={s.fix} marks={fixMarks} subs={s.fix.map((_, r) => `r=${r}`)} indexBase={null} />
</div>

<style>
	.bn {
		display: grid;
		gap: 0.8rem;
		margin: 0;
	}
	.bn > :global(*) {
		margin: 0;
	}
</style>
