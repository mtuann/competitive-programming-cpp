<script lang="ts">
	/** Draws one DcFrame: the segment tree over the states (edges under each node), the DSU forest, the history stack, the answers and the legend. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import TreeView from '../kit/TreeView.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { DcFrame } from './model';

	let { frame, lang = 'en' }: { frame: DcFrame; lang?: Lang } = $props();

	const T = {
		en: { seg: 'segment tree over the states [lo, hi), edges stored at each node', dsu: 'DSU forest (arrow = parent, sz under each root)', hist: 'history stack (attached root → its parent)', ans: 'ans[t] = components in state t', empty: 'empty', bottom: 'bottom', top: 'top' },
		vi: { seg: 'cây phân đoạn trên các trạng thái [lo, hi), cạnh lưu ở mỗi nút', dsu: 'rừng DSU (mũi tên = cha, sz dưới mỗi gốc)', hist: 'ngăn xếp lịch sử (gốc bị gắn → cha của nó)', ans: 'ans[t] = số thành phần ở trạng thái t', empty: 'rỗng', bottom: 'đáy', top: 'đỉnh' },
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
	const used = $derived(new Set<Mark>([...frame.seg, ...frame.dsu].map((x) => x.mark).filter(Boolean) as Mark[]));
	const legend = $derived(frame.legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	<TreeView nodes={frame.seg} title={t.seg} nodeWidth={62} slotGap={4} levelHeight={62} />
	<div class="dc-row">
		<TreeView nodes={frame.dsu} title={t.dsu} directed="up" nodeWidth={40} slotGap={8} levelHeight={58} />
		<Chips title={t.hist} empty={t.empty} items={frame.history} ends={[t.bottom, t.top]} />
	</div>
	<ArrayStrip title={t.ans} values={frame.answers} marks={frame.answerMarks} indexBase={0} />
	<Stats items={frame.stats} />
	<Legend {lang} items={legend} />
</div>

<style>
	.dc-row {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0.75rem;
		align-items: start;
	}
</style>
