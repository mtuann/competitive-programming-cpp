<script lang="ts">
	/** Draws one SkipFrame: the towers (level 0 at the bottom) with their forward links, update[] as chips, a legend. */
	import { svgFit } from '../kit/fit';
	import '../kit/kit.css';
	import ArrowMarkers from '../kit/ArrowMarkers.svelte';
	import { arrowUrl } from '../kit/arrows';
	import Chips from '../kit/Chips.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import type { SkipFrame } from './skiplist';
	import { scrollRegion } from '../kit/scroll-region';

	let { frame, lang = 'en', upd = true, minScale = 0.62 }: { frame: SkipFrame; lang?: Lang; upd?: boolean; minScale?: number } = $props();
	const uid = $props.id();

	const COLW = 54;
	const BOXW = 38;
	const BOXH = 24;
	const LEVH = 34;
	const LEFT = 30;
	const TOP = 24;
	const cols = $derived(frame.cols);
	const endX = $derived(LEFT + cols.length * COLW);
	const width = $derived(endX + 30);
	const height = $derived(TOP + frame.levels * LEVH + 4);
	const bx = (i: number) => LEFT + i * COLW;
	const by = (l: number) => TOP + (frame.levels - 1 - l) * LEVH;
	const cellMark = (i: number, l: number): Mark | undefined => frame.cells[`${cols[i].id},${l}`] ?? cols[i].mark;
	const arrowMark = (a: SkipFrame['arrows'][number]): Mark | undefined => {
		const m = cellMark(a.from, a.level);
		return m === 'visited' ? 'visited' : undefined;
	};
	const svgStyle = $derived(svgFit(width, minScale));
</script>

<div class="cpv-stack">
	<div class="cpv-scroll" use:scrollRegion>
	<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={svgStyle} role="img" aria-label={frame.title}>
		<ArrowMarkers {uid} prefix="cpv-skip" size={8} />
		<text class="cpv-title" x="1" y="12">{frame.title}</text>
		{#each Array.from({ length: frame.levels }, (_, l) => l) as l (l)}
			<text class="cpv-sub" x="2" y={by(l) + BOXH / 2 + 4}>{l}</text>
		{/each}
		{#each frame.arrows as a, k (k)}
			{@const x1 = bx(a.from) + BOXW}
			{@const x2 = a.to < 0 ? endX - 2 : bx(a.to)}
			{@const y = by(a.level) + BOXH / 2}
			<path class="cpv-edge" data-mark={arrowMark(a)} d={`M${x1} ${y} L${x2 - 8} ${y}`} marker-end={arrowUrl(uid, arrowMark(a) ?? 'none', 'cpv-skip')} />
		{/each}
		{#each Array.from({ length: frame.top }, (_, l) => l) as l (l)}
			<text class="cpv-sub" x={endX + 2} y={by(l) + BOXH / 2 + 4}>∅</text>
		{/each}
		{#each cols as c, i (c.id)}
			{#each Array.from({ length: c.h }, (_, l) => l) as l (l)}
				<g data-mark={cellMark(i, l)} opacity={c.ghost ? 0.55 : 1}>
					<rect class="cpv-shape" x={bx(i)} y={by(l)} width={BOXW} height={BOXH} rx="5" stroke-dasharray={c.ghost ? '4 3' : undefined} />
					<text class="cpv-text" x={bx(i) + BOXW / 2} y={by(l) + BOXH / 2 + 5} text-anchor="middle" style="font-size: 13px">{c.label}</text>
				</g>
			{/each}
		{/each}
	</svg>
	</div>
	{#if upd}<Chips title={frame.updTitle} items={frame.upd.map((t) => ({ text: t, mark: 'candidate' as Mark }))} empty="—" />{/if}
	{#if frame.legend.length}<Legend {lang} items={frame.legend} />{/if}
</div>
