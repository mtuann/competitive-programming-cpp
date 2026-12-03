<script lang="ts">
	/** Draws one PdsFrame: the node pool as a DAG (every version shares it), the roots of the arrays, the array in focus, the answers and the legend. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Chips from '../kit/Chips.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { PdsFrame } from './model';

	let { frame, lang = 'en' }: { frame: PdsFrame; lang?: Lang } = $props();

	const T = {
		en: { pool: 'node pool: value = sum of the node, #id under it; copies sit half a row lower', roots: 'roots[k] (k under the chip)', ans: 'answers', empty: 'none yet' },
		vi: { pool: 'vùng nhớ nút: giá trị = tổng của nút, #mã ở dưới; bản sao nằm thấp hơn nửa hàng', roots: 'roots[k] (k dưới mỗi ô)', ans: 'đáp án', empty: 'chưa có' },
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
	const used = $derived(new Set<Mark>([...frame.nodes.map((x) => x.mark), ...frame.edges.map((e) => e.mark)].filter(Boolean) as Mark[]));
	const legend = $derived(frame.legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	<GraphView nodes={frame.nodes} edges={frame.edges} directed title={t.pool} width={600} height={frame.height} radius={15} />
	<div class="pds-row">
		<Chips title={t.roots} empty={t.empty} items={frame.roots} />
		<Chips title={t.ans} empty={t.empty} items={frame.answers} />
	</div>
	<ArrayStrip title={frame.array.title} values={frame.array.values} marks={frame.array.marks} bracket={frame.array.bracket} indexBase={1} />
	<Stats items={frame.stats} />
	<Legend {lang} items={legend} />
</div>

<style>
	.pds-row {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0.75rem;
		align-items: start;
	}
</style>
