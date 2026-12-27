<script lang="ts">
	/**
	 * Draws one ApFrame: aligned rows of cells in ONE svg (so columns line up across rows), then chip
	 * panels, counters and a legend. Pure function of its props: renders on the server without JS.
	 */
	import { scrollRegion } from '../../kit/scroll-region';
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import Legend from '../../kit/Legend.svelte';
	import type { Lang } from '../../kit/types';
	import Chips from '../../kit/Chips.svelte';
	import Stats from '../../kit/Stats.svelte';
	import { apLabels } from './labels';
	import { bracketLevels, type ApFrame, type ApRow } from './types';

	let { frame, lang = 'en' }: { frame: ApFrame; lang?: Lang } = $props();

	const GAP = 5;
	const H = 40;
	const TITLE_H = 18;
	const LEVEL_H = 20;
	const ARC_H = 28;
	const INDEX_H = 15;
	const ROW_GAP = 12;

	const widest = $derived(Math.max(1, ...frame.rows.flatMap((r) => r.values.map((v) => String(v).length))));
	const W = $derived(Math.max(34, 14 + widest * 9));
	const cols = $derived(Math.max(1, ...frame.rows.map((r) => (r.offset ?? 0) + Math.max(r.values.length, 1))));
	// labels wider than a cell (e.g. "front/back" under column 0) need a margin on both sides
	const PAD = $derived(
		Math.ceil(Math.max(1, ...frame.rows.flatMap((r) => [...(r.pointers ?? []), ...(r.brackets ?? []).map((b) => ({ label: b.label ?? '' }))].map((p) => (p.label.length * 7 - W) / 2 + 1)))),
	);
	const gridW = $derived(cols * (W + GAP) - GAP + 2 * PAD);
	// row titles are 12px text (~6.4px per char): never clip them
	const titleW = $derived(Math.max(0, ...frame.rows.map((r) => (r.title ?? '').length * 6.4 + 4)));
	const width = $derived(Math.ceil(Math.max(gridW, titleW)));
	const x0 = (col: number) => PAD + col * (W + GAP);

	interface Layout {
		row: ApRow;
		off: number;
		titleY: number;
		cellsTop: number;
		levels: number[];
		nLevels: number;
		pointerRows: number[];
		pointerTop: number;
		bottom: number;
	}

	const layout = $derived.by(() => {
		let y = 0;
		const out: Layout[] = [];
		for (const row of frame.rows) {
			const brackets = row.brackets ?? [];
			const levels = bracketLevels(brackets);
			const nLevels = brackets.length ? Math.max(...levels) + 1 : 0;
			const titleY = y + 12;
			y += row.title ? TITLE_H : 0;
			y += nLevels * LEVEL_H;
			y += row.arcs?.length ? ARC_H : 0;
			const cellsTop = y + 2;
			y = cellsTop + H;
			if (row.indexBase !== null && row.values.length) y += INDEX_H;
			const pointers = row.pointers ?? [];
			const used = new Map<number, number>();
			const pointerRows = pointers.map((p) => {
				const r = used.get(p.at) ?? 0;
				used.set(p.at, r + 1);
				return r;
			});
			const pointerTop = y + 2;
			if (pointers.length) y += 26 + 13 * Math.max(0, ...pointerRows);
			out.push({ row, off: row.offset ?? 0, titleY, cellsTop, levels, nLevels, pointerRows, pointerTop, bottom: y });
			y += ROW_GAP;
		}
		return { rows: out, height: Math.max(y - ROW_GAP + 2, 10) };
	});

	function arcPath(L: Layout, from: number, to: number) {
		const xa = x0(L.off + from) + W / 2;
		const xb = x0(L.off + to) + W / 2;
		const yb = L.cellsTop - 2;
		const lift = Math.min(ARC_H - 4, 10 + 3 * Math.abs(to - from));
		const cy = yb - 2 * lift;
		const mx = (xa + xb) / 2;
		// arrowhead along the tangent at the end (control -> end)
		const dx = xb - mx;
		const dy = yb - cy;
		const len = Math.hypot(dx, dy) || 1;
		const ux = dx / len;
		const uy = dy / len;
		const hx = xb - ux * 7;
		const hy = yb - uy * 7;
		const head = `M${xb} ${yb} L${hx - uy * 4} ${hy + ux * 4} L${hx + uy * 4} ${hy - ux * 4} z`;
		return { d: `M${xa} ${yb} Q${mx} ${cy} ${xb} ${yb}`, head, lx: mx, ly: yb - lift - 3 };
	}

	const aria = $derived(frame.rows.map((r) => `${r.title ?? ''}: ${r.values.join(' ')}`).join('; '));
	const t = $derived(apLabels[lang]);
</script>

<div class="cpv-stack">
	<div class="cpv-scroll cpv-fit" use:scrollRegion>
	<svg class="cpv-svg ap" viewBox={`0 0 ${width} ${layout.height}`} style={svgFit(width)} role="img" aria-label={`${t.figure}. ${aria}`}>
		{#each layout.rows as L, r (r)}
			{@const row = L.row}
			{#if row.title}<text class="cpv-title" x={PAD} y={L.titleY}>{row.title}</text>{/if}

			{#each row.brackets ?? [] as b, k (k)}
				{@const xa = x0(L.off + b.from)}
				{@const xb = x0(L.off + b.to) + W}
				{@const ly = L.cellsTop - (row.arcs?.length ? ARC_H : 0) - 6 - L.levels[k] * LEVEL_H}
				<g class="bk" data-mark={b.mark}>
					<path class="cpv-bracket" d={`M${xa} ${ly + 5} V${ly - 2} H${xb} V${ly + 5}`} />
					{#if b.label}<text class="cpv-pointer" x={(xa + xb) / 2} y={ly - 5} text-anchor="middle">{b.label}</text>{/if}
				</g>
			{/each}

			{#each row.arcs ?? [] as a, k (k)}
				{@const p = arcPath(L, a.from, a.to)}
				<g class="arc" data-mark={a.mark}>
					<path class="cpv-edge" data-mark={a.mark} d={p.d} />
					<path class="head" d={p.head} />
					{#if a.label}<text class="cpv-pointer" x={p.lx} y={p.ly} text-anchor="middle">{a.label}</text>{/if}
				</g>
			{/each}

			{#if row.values.length === 0}
				<g class="empty">
					<rect x={x0(L.off)} y={L.cellsTop} width={W} height={H} rx="7" />
					<text class="cpv-sub" x={x0(L.off) + W / 2} y={L.cellsTop + H / 2 + 4} text-anchor="middle">{row.empty ?? t.empty}</text>
				</g>
			{/if}
			{#each row.values as v, i (i)}
				{@const sub = row.subs?.[i]}
				<g data-mark={row.marks?.[i]}>
					<rect class="cpv-shape" x={x0(L.off + i)} y={L.cellsTop} width={W} height={H} rx="7" />
					<text class="cpv-text" x={x0(L.off + i) + W / 2} y={L.cellsTop + (sub !== undefined ? 18 : H / 2 + 5)} text-anchor="middle">{v}</text>
					{#if sub !== undefined}<text class="cpv-sub" x={x0(L.off + i) + W / 2} y={L.cellsTop + 33} text-anchor="middle">{sub}</text>{/if}
				</g>
				{#if row.indexBase !== null}
					<text class="cpv-sub" x={x0(L.off + i) + W / 2} y={L.cellsTop + H + 12} text-anchor="middle">{i + (row.indexBase ?? 0)}</text>
				{/if}
			{/each}

			{#each row.pointers ?? [] as p, k (k)}
				{@const cx = x0(L.off + p.at) + W / 2}
				{@const y0 = L.pointerTop}
				<g class="ptr" data-mark={p.mark}>
					{#if L.pointerRows[k] === 0}
						<path class="cpv-pointer-line" d={`M${cx} ${y0 + 6} V${y0 + 12}`} />
						<path class="cpv-pointer-head" d={`M${cx} ${y0} L${cx + 4.5} ${y0 + 7} L${cx - 4.5} ${y0 + 7} z`} />
					{/if}
					<text class="cpv-pointer" x={cx} y={y0 + 24 + 13 * L.pointerRows[k]} text-anchor="middle">{p.label}</text>
				</g>
			{/each}
		{/each}
	</svg>
	</div>

	{#if frame.panels?.length}
		<div class="cpv-row">
			{#each frame.panels as panel, k (k)}<Chips {...panel} />{/each}
		</div>
	{/if}
	{#if frame.stats?.length}<Stats items={frame.stats} />{/if}
	{#if frame.legend?.length}<Legend {lang} items={frame.legend} />{/if}
</div>

<style>
	.ap {
		font-variant-ligatures: none;
	}
	.empty rect {
		fill: none;
		stroke: var(--cp-viz-border);
		stroke-dasharray: 4 3;
	}
	/* the mark's color (theme.css --cp-mark-color) is reused by arrow heads, brackets and labels */
	.arc .head {
		fill: var(--cp-mark-color, var(--cp-viz-edge));
	}
	.bk .cpv-bracket {
		stroke: var(--cp-mark-color, var(--sl-color-accent));
	}
	.bk .cpv-pointer,
	.ptr .cpv-pointer {
		fill: var(--cp-mark-ink, var(--sl-color-accent-high)); /* text: the 4.5:1 ink of the mark (theme.css) */
	}
	.ptr .cpv-pointer-head {
		fill: var(--cp-mark-color, var(--sl-color-accent-high));
	}
	.ptr .cpv-pointer-line {
		stroke: var(--cp-mark-color, var(--sl-color-accent-high));
	}
</style>
