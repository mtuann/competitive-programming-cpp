<script lang="ts">
	/** Draws one OdtFrame: the array with one bracket per interval (labelled with its value), the interval set, counters and the legend. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { OdtFrame } from './model';

	let { frame, lang = 'en' }: { frame: OdtFrame; lang?: Lang } = $props();

	const T = {
		en: { arr: 'the array; each bracket = one interval, labelled with its value', set: 'the interval set (sorted by l)' },
		vi: { arr: 'mảng; mỗi ngoặc = một đoạn, ghi giá trị của nó', set: 'tập các đoạn (sắp theo l)' },
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
	const used = $derived(new Set<Mark>(frame.segs.map((x) => x.mark).filter(Boolean) as Mark[]));
	const legend = $derived(frame.legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	<ArrayStrip title={t.arr} values={frame.a} marks={frame.marks} indexBase={1} brackets={frame.brackets} />
	<Chips title={t.set} items={frame.segs} />
	<Stats items={frame.stats} />
	<Legend {lang} items={legend} />
</div>
