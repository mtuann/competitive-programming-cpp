<script lang="ts">
	/** Draws one TreapFrame: the pieces as treaps (x = position in the sequence, y = depth, priority under each letter), the sequence with its pieces, counters and the legend. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import GraphView from '../kit/GraphView.svelte';
	import Legend from '../kit/Legend.svelte';
	import Stats from '../kit/Stats.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { TreapFrame } from './model';

	let { frame, lang = 'en' }: { frame: TreapFrame; lang?: Lang } = $props();

	const T = {
		en: { tree: 'treap: letter, priority under it (↻ = reverse tag); each letter above its position', seq: 'the sequence (in-order)' },
		vi: { tree: 'treap: chữ cái, độ ưu tiên ở dưới (↻ = nhãn đảo); mỗi chữ nằm trên vị trí của nó', seq: 'dãy (thứ tự giữa)' },
	} satisfies Record<Lang, unknown>;
	const t = $derived(T[lang]);
	const used = $derived(new Set<Mark>(frame.nodes.map((x) => x.mark).filter(Boolean) as Mark[]));
	const legend = $derived(frame.legend.filter((l) => used.has(l.mark)));
</script>

<div class="cpv-stack">
	<GraphView nodes={frame.nodes} edges={frame.edges} directed title={t.tree} width={560} height={frame.height} radius={17} />
	<ArrayStrip title={t.seq} values={frame.seq} marks={frame.seqMarks} brackets={frame.brackets} indexBase={1} />
	<Stats items={frame.stats} />
	<Legend {lang} items={legend} />
</div>
