<script lang="ts">
	/** Draws one TreeFrame: the tree (TreeView) above its array / sorted order (ArrayStrip), with a legend of the marks used. */
	import TreeView from '../kit/TreeView.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { TreeFrame } from './tree-ops';

	let { frame, lang = 'en' }: { frame: TreeFrame; lang?: Lang } = $props();
	const LABELS: Record<Lang, Partial<Record<Mark, string>>> = {
		en: { active: 'moving value / current node', visited: 'compared / path so far', candidate: 'larger child / candidate answer', done: 'in place / the answer' },
		vi: { active: 'giá trị đang di chuyển / nút hiện tại', visited: 'được so sánh / đường đã đi', candidate: 'con lớn hơn / ứng viên', done: 'đã đúng chỗ / đáp án' },
	};
	const items = $derived(
		(['active', 'visited', 'candidate', 'done'] as Mark[])
			.filter((m) => Object.values(frame.marks).includes(m))
			.map((m) => ({ mark: m, label: LABELS[lang][m] ?? m })),
	);
</script>

{#if frame.nodes.length}
	<TreeView nodes={frame.nodes} title={frame.treeTitle} nodeWidth={40} levelHeight={64} />
{/if}
<ArrayStrip values={frame.values} marks={frame.marks} title={frame.arrayTitle} empty="∅" />
{#if items.length}<Legend {lang} {items} />{/if}
