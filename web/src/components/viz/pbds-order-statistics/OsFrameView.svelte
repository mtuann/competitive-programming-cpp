<script lang="ts">
	/** Draws one OsFrame: the tree with subtree sizes above the sorted keys with their 0-based ranks, and a legend. */
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { OsFrame } from './os-tree';

	let { frame, lang = 'en' }: { frame: OsFrame; lang?: Lang } = $props();
	const LABELS: Record<Lang, Partial<Record<Mark, string>>> = {
		en: { active: 'current node', visited: 'path so far / ranks counted (< x)', muted: 'ranks skipped', done: 'the answer' },
		vi: { active: 'nút hiện tại', visited: 'đường đã đi / thứ hạng đã đếm (< x)', muted: 'thứ hạng đã bỏ qua', done: 'đáp án' },
	};
	const used = $derived(new Set([...Object.values(frame.marks), ...frame.nodes.map((n) => n.mark)]));
	const items = $derived(
		(['active', 'visited', 'muted', 'done'] as Mark[]).filter((m) => used.has(m)).map((m) => ({ mark: m, label: LABELS[lang][m] ?? m })),
	);
</script>

<TreeView nodes={frame.nodes} title={frame.treeTitle} nodeWidth={44} levelHeight={62} />
<ArrayStrip values={frame.values} marks={frame.marks} title={frame.arrayTitle} brackets={frame.bracket ? [frame.bracket] : []} minScale={0.6} />
{#if items.length}<Legend {lang} {items} />{/if}
