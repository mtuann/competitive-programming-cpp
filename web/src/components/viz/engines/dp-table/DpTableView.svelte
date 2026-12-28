<script lang="ts">
	/**
	 * Draws one DpTableState as SVG: a Matrix-style grid plus transition arrows.
	 * Pure render (no state, no effects): works server-side without client:*.
	 */
	import { scrollRegion } from '../../kit/scroll-region';
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import ArrowMarkers from '../../kit/ArrowMarkers.svelte';
	import { arrowUrl } from '../../kit/arrows';
	import type { Mark } from '../../kit/marks';
	import type { Lang } from '../../kit/types';
	import { arrowsOf, cellMarks, type Cell, type DpTableState } from './dp-table';
	import { dpTableText } from './labels';

	interface Props {
		state: DpTableState;
		/** Fixed cell width; default grows with the longest value. */
		cellWidth?: number;
		cellHeight?: number;
		/** Accessible name for the picture. */
		label?: string;
		/** Language of the name used when there is no label and no title. */
		lang?: Lang;
	}

	let { state: s, cellWidth, cellHeight = 34, label, lang = 'en' }: Props = $props();

	/** Hydration-safe id for this table's arrow-head markers. */
	const uid = $props.id();
	const GAP = 10;
	const BADGE_H = 15;
	const HEAD_MARKS: Mark[] = ['visited', 'done', 'bad', 'active', 'candidate'];
	const rows = $derived(s.cells);
	const nRows = $derived(rows.length);
	const nCols = $derived(Math.max(0, ...rows.map((r) => r.length)));
	const marks = $derived(cellMarks(s));
	const arrows = $derived(arrowsOf(s));
	const longest = $derived(
		Math.max(1, ...rows.flat().map((v) => String(v ?? '').length), ...(s.colHeaders ?? []).map((v) => String(v).length)),
	);
	const CW = $derived(cellWidth ?? Math.max(34, 14 + longest * 8.5));
	const titleH = $derived(s.title ? 20 : 0);
	const headH = $derived(s.colHeaders || s.corner ? 18 : 0);
	const rowHeadW = $derived(
		s.rowHeaders || s.corner
			? 12 + Math.max(String(s.corner ?? '').length * 6.5, ...(s.rowHeaders ?? []).map((h) => String(h).length * 7.5))
			: 0,
	);
	/** Two cells in one row are joined by an arc under the row; its depth grows with the distance. */
	const sag = (a: Cell, b: Cell) => Math.min(58, 16 + Math.abs(a[1] - b[1]) * 9);
	/** Same-row arrows that skip over cells become arcs; neighbors get a straight arrow. */
	const isArc = (a: Cell, b: Cell) => a[0] === b[0] && Math.abs(a[1] - b[1]) > 1;
	/** Labels sit as badges on the top edge of the source cell; badges on row 0 need room above the table. */
	const badgePad = $derived(arrows.some((a) => a.label && a.from[0] === 0) ? BADGE_H / 2 + 2 : 0);
	const arcPad = $derived(
		Math.max(0, ...arrows.filter((a) => isArc(a.from, a.to) && a.from[0] === nRows - 1).map((a) => sag(a.from, a.to) * 0.75 + 4)),
	);
	const top = $derived(titleH + headH + badgePad);
	const width = $derived(rowHeadW + nCols * (CW + GAP) - GAP + 2);
	const height = $derived(top + nRows * (cellHeight + GAP) - GAP + 2 + arcPad);
	const cx = (c: number) => rowHeadW + 1 + c * (CW + GAP);
	const cy = (r: number) => top + 1 + r * (cellHeight + GAP);
	const mid = (p: Cell) => [cx(p[1]) + CW / 2, cy(p[0]) + cellHeight / 2] as const;

	/** Straight arrow from border to border, or an arc under the row for two distant cells in one row. */
	function arrowPath(a: Cell, b: Cell) {
		const [ax, ay] = mid(a);
		const [bx, by] = mid(b);
		if (isArc(a, b)) {
			const y = cy(a[0]) + cellHeight;
			const h = sag(a, b);
			const dir = bx > ax ? 1 : -1;
			return `M${ax + dir * 4} ${y + 1} C${ax + dir * 4} ${y + h} ${bx - dir * 4} ${y + h} ${bx - dir * 4} ${y + 2}`;
		}
		const dx = bx - ax;
		const dy = by - ay;
		const exit = (w: number, h: number) => Math.min(dx ? w / 2 / Math.abs(dx) : Infinity, dy ? h / 2 / Math.abs(dy) : Infinity);
		const t0 = exit(CW + 2, cellHeight + 2);
		const t1 = 1 - exit(CW + 3, cellHeight + 3);
		return `M${ax + dx * t0} ${ay + dy * t0} L${ax + dx * t1} ${ay + dy * t1}`;
	}
</script>

<div class="cpv-scroll cpv-fit" use:scrollRegion>
<svg
	class="cpv-svg dpt"
	viewBox={`0 0 ${width} ${height}`}
	style={svgFit(width)}
	role="img"
	aria-label={label ?? s.title ?? dpTableText[lang].table}
>
	<ArrowMarkers {uid} prefix="cpv-dpt-head" marks={HEAD_MARKS} size={9} refX={9} />
	{#if s.title}<text class="cpv-title" x="1" y="12">{s.title}</text>{/if}
	{#if s.corner}
		<text class="cpv-sub" x={rowHeadW - 8} y={titleH + headH - 6} text-anchor="end">{s.corner}</text>
	{/if}
	{#if s.colHeaders}
		{#each s.colHeaders as h, c (c)}
			<text class="cpv-sub" x={cx(c) + CW / 2} y={titleH + headH - 6} text-anchor="middle">{h}</text>
		{/each}
	{/if}
	{#each rows as row, r (r)}
		{#if s.rowHeaders}
			<text class="cpv-sub" x={rowHeadW - 8} y={cy(r) + cellHeight / 2 + 4} text-anchor="end">{s.rowHeaders[r]}</text>
		{/if}
		{#each row as value, c (c)}
			<g data-mark={marks[`${r},${c}`]} class:empty={value === null || value === ''}>
				<rect class="cpv-shape" x={cx(c)} y={cy(r)} width={CW} height={cellHeight} rx="6" />
				<text class="cpv-text" x={cx(c) + CW / 2} y={cy(r) + cellHeight / 2 + 5} text-anchor="middle" style="font-size: 13px">{value ?? ''}</text>
			</g>
		{/each}
	{/each}
	{#each arrows as a, k (k)}
		{@const m = a.mark ?? 'visited'}
		<path class="cpv-edge dpt-arrow" data-mark={m} d={arrowPath(a.from, a.to)} marker-end={arrowUrl(uid, HEAD_MARKS.includes(m) ? m : 'visited', 'cpv-dpt-head')} />
	{/each}
	{#each arrows as a, k (k)}
		{#if a.label}
			{@const w = 10 + a.label.length * 7.2}
			{@const [lx] = mid(a.from)}
			{@const ly = cy(a.from[0])}
			<rect class="cpv-edge-label-bg" x={lx - w / 2} y={ly - BADGE_H / 2 - 1} width={w} height={BADGE_H} rx={BADGE_H / 2} />
			<text class="cpv-edge-label" x={lx} y={ly + 3} text-anchor="middle">{a.label}</text>
		{/if}
	{/each}
</svg>
</div>

<style>
	.empty .cpv-shape {
		fill-opacity: 0.45;
		stroke-dasharray: 3 3;
	}
	.dpt-arrow {
		stroke-linecap: round;
	}
</style>
