<script lang="ts">
	import type { Mark } from './marks';

	interface Props {
		/** rows[r][c]; use '' for an empty cell. */
		rows: (string | number)[][];
		rowHeaders?: (string | number)[];
		colHeaders?: (string | number)[];
		/** Mark per cell, keyed "r,c". */
		marks?: Record<string, Mark | undefined>;
		/** Mark for a whole row (cell marks win). */
		rowMarks?: Record<number, Mark | undefined>;
		/** Mark for a whole column (row and cell marks win). */
		colMarks?: Record<number, Mark | undefined>;
		title?: string;
		cellWidth?: number;
		cellHeight?: number;
		/** Draw a vertical separator before this column (e.g. the augmented "| rhs" column). */
		separatorBefore?: number;
	}

	let { rows, rowHeaders, colHeaders, marks = {}, rowMarks = {}, colMarks = {}, title, cellWidth, cellHeight = 34, separatorBefore }: Props = $props();

	const GAP = 4;
	const cols = $derived(Math.max(0, ...rows.map((r) => r.length)));
	const longest = $derived(Math.max(1, ...rows.flat().map((v) => String(v).length), ...(colHeaders ?? []).map((v) => String(v).length)));
	const CW = $derived(cellWidth ?? Math.max(36, 14 + longest * 8.5));
	const titleH = $derived(title ? 20 : 0);
	const headH = $derived(colHeaders ? 18 : 0);
	const rowHeadW = $derived(rowHeaders ? 12 + Math.max(...rowHeaders.map((h) => String(h).length)) * 7.5 : 0);
	const width = $derived(rowHeadW + cols * (CW + GAP) - GAP + 2);
	const height = $derived(titleH + headH + rows.length * (cellHeight + GAP) - GAP + 2);
	const cx = (c: number) => rowHeadW + 1 + c * (CW + GAP) + (separatorBefore !== undefined && c >= separatorBefore ? 6 : 0);
	const cy = (r: number) => titleH + headH + 1 + r * (cellHeight + GAP);
	const markOf = (r: number, c: number) => marks[`${r},${c}`] ?? rowMarks[r] ?? colMarks[c];
</script>

<svg class="cpv-svg" viewBox={`0 0 ${width + (separatorBefore !== undefined ? 6 : 0)} ${height}`} style={`max-width:${width + 6}px`} role="img" aria-label={title ?? 'table'}>
	{#if title}<text class="cpv-title" x="1" y="12">{title}</text>{/if}
	{#if colHeaders}
		{#each colHeaders as h, c (c)}
			<text class="cpv-sub" x={cx(c) + CW / 2} y={titleH + 12} text-anchor="middle">{h}</text>
		{/each}
	{/if}
	{#each rows as row, r (r)}
		{#if rowHeaders}
			<text class="cpv-sub" x={rowHeadW - 8} y={cy(r) + cellHeight / 2 + 4} text-anchor="end">{rowHeaders[r]}</text>
		{/if}
		{#each row as value, c (c)}
			<g data-mark={markOf(r, c)}>
				<rect class="cpv-shape" x={cx(c)} y={cy(r)} width={CW} height={cellHeight} rx="6" />
				<text class="cpv-text" x={cx(c) + CW / 2} y={cy(r) + cellHeight / 2 + 5} text-anchor="middle" style="font-size: 13px">{value}</text>
			</g>
		{/each}
	{/each}
	{#if separatorBefore !== undefined}
		{@const sx = cx(separatorBefore) - 5}
		<line x1={sx} x2={sx} y1={titleH + headH} y2={height} stroke="var(--cp-viz-edge)" stroke-width="1.5" stroke-dasharray="3 3" />
	{/if}
</svg>
