<script lang="ts">
	/** Draws one DsuFrame: the forest (child → parent arrows), the parent and size arrays, the counters and the operation list. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { DsuFrame } from './dsu';

	let { frame, lang = 'en', showOps = true }: { frame: DsuFrame; lang?: Lang; showOps?: boolean } = $props();

	const T = {
		en: {
			forest: 'DSU forest (arrow = parent; sz = size at a root)',
			parent: 'parent',
			size: 'size (only roots count)',
			ops: 'operations',
			sets: 'sets',
			largest: 'largest',
			marks: { active: 'current node / pointer just changed', visited: 'path walked by find', done: 'root = representative', candidate: 'other element of the call', bad: 'same set: rejected', muted: 'stale size (not a root)' },
		},
		vi: {
			forest: 'Rừng DSU (mũi tên = cha; sz = kích thước tại gốc)',
			parent: 'parent',
			size: 'size (chỉ tính tại gốc)',
			ops: 'các thao tác',
			sets: 'số tập',
			largest: 'lớn nhất',
			marks: { active: 'nút đang xét / con trỏ vừa đổi', visited: 'đường find đã đi', done: 'gốc = đại diện', candidate: 'phần tử còn lại của lời gọi', bad: 'cùng tập: bị loại', muted: 'size cũ (không phải gốc)' },
		},
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);

	const nodes = $derived(
		frame.parent.map((p, x) => ({
			id: x,
			parent: p === x ? null : p,
			label: x,
			sub: p === x ? `sz ${frame.size[x]}` : undefined,
			mark: frame.nodeMarks[x],
			edgeMark: frame.edgeMarks[x],
		})),
	);
	const sizeMarks = $derived(Object.fromEntries(frame.parent.map((p, x) => [x, p === x ? frame.nodeMarks[x] : ('muted' as Mark)])));
	const opMarks = $derived(Object.fromEntries(frame.ops.map((_, k) => [k, k === frame.current ? ('active' as Mark) : k < frame.current ? ('visited' as Mark) : undefined])));
	const used = $derived(new Set<Mark>([...Object.values(frame.nodeMarks), ...Object.values(frame.edgeMarks), 'muted'].filter(Boolean) as Mark[]));
	const legend = $derived((['active', 'visited', 'done', 'candidate', 'bad', 'muted'] as const).filter((m) => used.has(m)).map((m) => ({ mark: m, label: t.marks[m] })));
</script>

<div class="cpv-stack">
	<TreeView {nodes} directed="up" title={t.forest} nodeWidth={38} slotGap={6} levelHeight={60} />
	<ArrayStrip values={frame.parent} marks={frame.nodeMarks} title={t.parent} minScale={0.8} />
	<ArrayStrip values={frame.size} marks={sizeMarks} title={t.size} minScale={0.8} />
	<Stats items={[{ label: t.sets, value: frame.components }, { label: t.largest, value: frame.largest }]} />
	{#if showOps && frame.ops.length}
		<ArrayStrip values={frame.ops} marks={opMarks} title={t.ops} indexBase={null} minScale={0.8} />
	{/if}
	<Legend {lang} items={legend} />
</div>
