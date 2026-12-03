<script lang="ts">
	/** Draws one DotFrame: the rooted tree (sub = color, then "→ answer" once finished), the kept set or the sack, the set being poured, counters and the legend. */
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { DotFrame } from './model';

	let { frame, lang = 'en' }: { frame: DotFrame; lang?: Lang } = $props();

	const T = { en: { tree: 'tree (under each vertex: c = color, → answer)', empty: 'empty' }, vi: { tree: 'cây (dưới mỗi đỉnh: c = màu, → đáp án)', empty: 'rỗng' } } satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
	const nodes = $derived(
		Array.from({ length: frame.n }, (_, i) => i + 1).map((v) => ({
			id: v,
			parent: frame.parent[v] === 0 ? null : frame.parent[v],
			label: v,
			sub: frame.ans[v] === undefined ? `c${frame.color[v]}` : `c${frame.color[v]}→${frame.ans[v]}`,
			mark: frame.marks[v],
		})),
	);
	const used = $derived(new Set<Mark>(frame.marks.filter(Boolean) as Mark[]));
	const legend = $derived(frame.legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	<TreeView {nodes} title={t.tree} nodeWidth={44} slotGap={6} levelHeight={60} />
	<Chips title={frame.main.title} empty={t.empty} items={frame.main.items} />
	{#if frame.second}<Chips title={frame.second.title} empty={t.empty} items={frame.second.items} />{/if}
	<Stats items={frame.stats} />
	<Legend {lang} items={legend} />
</div>
