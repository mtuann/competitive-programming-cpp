<script lang="ts">
	/** Draws one IsoFrame: the two rooted trees (sub = "#id"), the dictionary (or the two dictionaries of the bug), the root ids and the legend. */
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { IsoFrame } from './ahu';

	let { frame, lang = 'en' }: { frame: IsoFrame; lang?: Lang } = $props();

	const T = {
		en: {
			empty: 'empty',
			rootA: 'root id of A',
			rootB: 'root id of B',
			verdict: 'answer',
			marks: { active: 'vertex being encoded', visited: 'its children (ids read)', done: 'has its id (#id)', candidate: 'waiting in BFS order', bad: 'root ids differ' },
		},
		vi: {
			empty: 'rỗng',
			rootA: 'id gốc của A',
			rootB: 'id gốc của B',
			verdict: 'đáp án',
			marks: { active: 'đỉnh đang mã hóa', visited: 'các con của nó (đọc id)', done: 'đã có id (#id)', candidate: 'đang chờ theo thứ tự BFS', bad: 'id hai gốc khác nhau' },
		},
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);

	const views = $derived(
		frame.trees.map((tr) => ({
			title: tr.title,
			nodes: Array.from({ length: tr.n }, (_, i) => i + 1).map((v) => ({
				id: v,
				parent: tr.parent[v] === 0 ? null : tr.parent[v],
				label: v,
				sub: tr.sub[v],
				mark: tr.marks[v],
				edgeMark: tr.edgeMarks[v],
			})),
		})),
	);
	const stats = $derived([
		{ label: t.rootA, value: frame.rootA ?? '?' },
		{ label: t.rootB, value: frame.rootB ?? '?' },
		...(frame.verdict ? [{ label: t.verdict, value: frame.verdict, mark: (frame.verdict === 'YES' ? 'done' : 'bad') as Mark }] : []),
	]);
	const used = $derived(new Set<Mark>(frame.trees.flatMap((tr) => tr.marks.filter(Boolean) as Mark[])));
	const legend = $derived((['active', 'visited', 'candidate', 'done', 'bad'] as const).filter((m) => used.has(m)).map((m) => ({ mark: m, label: t.marks[m] })));
</script>

<div class="cpv-stack">
	<div class="ti-trees">
		{#each views as v (v.title)}
			<TreeView nodes={v.nodes} title={v.title} nodeWidth={40} slotGap={6} levelHeight={60} />
		{/each}
	</div>
	{#each frame.dicts as d (d.title)}
		<Chips title={d.title} empty={t.empty} items={d.entries.map((e) => ({ text: e.sig, sub: `#${e.id}`, mark: e.mark }))} />
	{/each}
	<Stats items={stats} />
	<Legend {lang} items={legend} />
</div>

<style>
	.ti-trees {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
		gap: 0.75rem;
		align-items: start;
	}
</style>
