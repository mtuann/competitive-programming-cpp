<script lang="ts">
	/** Draws one MoFrame: the queries as points (l, r) in Mo order, the array with its blocks and the window, the sorted queries, the counts K_s, counters and the legend. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Chips from '../kit/Chips.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Lang } from '../kit/types';
	import type { MoFrame } from './model';

	let { frame, lang = 'en' }: { frame: MoFrame; lang?: Lang } = $props();

	const T = {
		en: { plot: 'each query as a point: l to the right, r downwards; arrows = the order Mo answers them', arr: 'the array (0-based) with its blocks; shaded = the window [L, R]', qs: 'queries in Mo order', cnt: 'counts K_s in the window', win: 'window' },
		vi: { plot: 'mỗi truy vấn là một điểm: l sang phải, r đi xuống; mũi tên = thứ tự Mo trả lời', arr: 'mảng (đánh số từ 0) và các khối; vùng tô = cửa sổ [L, R]', qs: 'truy vấn theo thứ tự Mo', cnt: 'số lần K_s trong cửa sổ', win: 'cửa sổ' },
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
</script>

<div class="cpv-stack">
	<GraphView nodes={frame.nodes} edges={frame.edges} directed title={t.plot} width={520} height={240} radius={15} />
	<ArrayStrip
		title={t.arr}
		values={frame.a}
		marks={frame.marks}
		indexBase={0}
		brackets={frame.blocks}
		box={frame.window ? { from: frame.window[0], to: frame.window[1], label: t.win } : null}
	/>
	<Chips title={t.qs} items={frame.queries} />
	<Chips title={t.cnt} items={frame.counts} />
	<Stats items={frame.stats} />
	<Legend {lang} items={frame.legend} />
</div>
