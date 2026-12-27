<script lang="ts">
	/** Draws one SpFrame: the reduced graph, the queue, and the decomposition tree built so far. */
	import Chips from '../kit/Chips.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Lang } from '../kit/types';
	import type { SpFrame } from './sp';

	let { frame, lang = 'en' }: { frame: SpFrame; lang?: Lang } = $props();

	const T = {
		en: {
			graph: 'Reduced graph (edge names = tree nodes)',
			tree: 'Decomposition tree (leaves = input edges)',
			queue: 'Queue',
			empty: 'empty',
			marks: { active: 'made in this step', visited: 'terminal, never deleted', candidate: 'waiting in the queue', done: 'just folded into its parent', bad: 'stuck', muted: 'deleted' },
		},
		vi: {
			graph: 'Đồ thị đã rút gọn (tên cạnh = nút của cây)',
			tree: 'Cây phân rã (lá = cạnh của dữ liệu vào)',
			queue: 'Hàng đợi',
			empty: 'rỗng',
			marks: { active: 'tạo ra ở bước này', visited: 'đầu mút, không bao giờ bị xóa', candidate: 'chờ trong hàng đợi', done: 'vừa gộp vào nút cha', bad: 'bị kẹt', muted: 'đã xóa' },
		},
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
	const used = $derived(new Set([...frame.nodes.map((n) => n.mark), ...frame.tree.map((n) => n.mark)].filter(Boolean)));
	const legend = $derived((['active', 'visited', 'candidate', 'done', 'bad', 'muted'] as const).filter((m) => used.has(m)).map((m) => ({ mark: m, label: t.marks[m] })));
</script>

<div class="cpv-stack">
	<GraphView
		title={t.graph}
		width={460}
		height={210}
		nodes={frame.nodes.map((n) => ({ id: n.v, label: n.v, x: n.x, y: n.y, sub: n.sub, mark: n.mark }))}
		edges={frame.edges.map((e) => ({ from: e.u, to: e.v, label: e.label, mark: e.mark, ...(e.bend === undefined ? {} : { bend: e.bend }) }))}
		autoBend
	/>
	<Chips title={t.queue} empty={t.empty} items={frame.queue.map((v) => ({ text: String(v), mark: 'candidate' as const }))} />
	<TreeView title={t.tree} nodes={frame.tree} nodeWidth={40} slotGap={6} levelHeight={56} minScale={0.75} />
	<Legend {lang} items={legend} />
</div>
