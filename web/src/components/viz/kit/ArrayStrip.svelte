<script lang="ts">
	import ArrowMarkers from './ArrowMarkers.svelte';
	import { arcPath, arrowUrl } from './arrows';
	import { rangeLevels, type Mark } from './marks';
	import { scrollRegion } from './scroll-region';
	import { svgFit } from './fit';
	import './kit.css';

	interface Pointer {
		/** Cell index (in the same numbering as `values`, i.e. 0-based position in the array). */
		at: number;
		label: string;
		mark?: Mark;
	}

	interface Range {
		/** Inclusive 0-based cell range. */
		from: number;
		to: number;
		label?: string;
		mark?: Mark;
	}

	interface Props {
		/** Cell values; `null` = not computed yet (dashed empty cell, e.g. a dp / pi / z entry still to fill). */
		values: (string | number | null)[];
		/** Mark per 0-based position. */
		marks?: Record<number, Mark | undefined>;
		/** Number shown under cell 0 (any integer, e.g. 0 or 1). Use null to hide indices. */
		indexBase?: number | null;
		/** Named pointers drawn under the cells (e.g. lo / mid / hi). Several pointers may share a cell. */
		pointers?: Pointer[];
		/** Inclusive 0-based range drawn as a bracket above the cells. */
		bracket?: [number, number] | null;
		bracketLabel?: string;
		/** More brackets; overlapping ones stack upwards. */
		brackets?: Range[];
		/** Curved arrows above the cells, from cell `from` to cell `to`. */
		arcs?: Range[];
		/**
		 * A shaded box behind the inclusive 0-based cells [from, to] (a window, a Z-box, the block being
		 * merged), tinted in `mark` (default 'range'); a `label` is drawn on a bracket above it.
		 */
		box?: Range | null;
		/** Shift the cells right by this many empty columns (align a strip under another one). */
		offset?: number;
		/** Text in a dashed box when `values` is empty. */
		empty?: string;
		title?: string;
		/** Small text under each value (e.g. a second array). */
		subs?: (string | number | undefined)[];
		cellWidth?: number;
		/**
		 * Smallest scale the drawing may shrink to on narrow screens (e.g. 0.8 keeps 14px values ≥ 11px);
		 * below it the strip scrolls sideways. Default: shrink freely.
		 */
		minScale?: number;
		/** Text under the drawing, outside the SVG (a <figcaption>; long text wraps instead of being clipped). */
		caption?: string;
	}

	let {
		values,
		marks = {},
		indexBase = 0,
		pointers = [],
		bracket = null,
		bracketLabel = '',
		brackets = [],
		arcs = [],
		box = null,
		offset = 0,
		empty = '∅',
		title,
		subs,
		cellWidth,
		minScale,
		caption,
	}: Props = $props();

	const GAP = 6;
	const H = 40;
	const HEAD = 10;
	const ARC_H = 28;
	const LEVEL_H = 18;
	/** Hydration-safe id for the arrow-head markers. */
	const uid = $props.id();
	const cells = $derived(Math.max(values.length, 1));
	const widest = $derived(Math.max(1, ...values.map((v) => String(v ?? '').length)));
	const W = $derived(cellWidth ?? Math.max(40, 14 + widest * 9));
	/** Room around the cells for the box outline (only when a box is drawn). */
	const BOX_OUT = 2.5;
	const boxPad = $derived(box ? 3 : 0);
	const allBrackets = $derived<Range[]>([
		...(bracket ? [{ from: bracket[0], to: bracket[1], label: bracketLabel }] : []),
		...brackets,
		...(box?.label ? [{ from: box.from, to: box.to, label: box.label, mark: box.mark ?? 'range' }] : []),
	]);
	const levels = $derived(rangeLevels(allBrackets));
	const nLevels = $derived(allBrackets.length ? Math.max(...levels) + 1 : 0);
	const titleH = $derived(title ? 18 : 0);
	const bracketH = $derived(nLevels ? 22 + (nLevels - 1) * LEVEL_H : 0);
	const arcH = $derived(arcs.length ? ARC_H : 0);
	const top = $derived(titleH + bracketH + arcH + 2 + boxPad);
	const indexH = $derived(indexBase === null || values.length === 0 ? 0 : 16);
	const pointerRows = $derived.by(() => {
		// stack pointers that share a cell
		const rows = new Map<number, number>();
		return pointers.map((p) => {
			const r = rows.get(p.at) ?? 0;
			rows.set(p.at, r + 1);
			return r;
		});
	});
	const pointerH = $derived(pointers.length ? 28 + 14 * Math.max(0, ...pointerRows) : 0);
	const emptyW = $derived(Math.max(W, 14 + empty.length * 8));
	const width = $derived((values.length ? (offset + cells) * (W + GAP) - GAP + 2 : offset * (W + GAP) + emptyW + 2) + 2 * boxPad);
	/** Space under the cells before the pointers: the index row, or the box outline when indices are hidden. */
	const belowH = $derived(Math.max(indexH, values.length ? boxPad : 0));
	const height = $derived(top + H + belowH + pointerH + 2);
	const x = (i: number) => 1 + boxPad + (offset + i) * (W + GAP);
	const cx = (i: number) => x(i) + W / 2;
	const svgStyle = $derived(svgFit(width, minScale));

	/** Quadratic arc over the row; ends HEAD before the target so the arrow tip lands on the cell top. */
	const arc = (a: Range) => arcPath(cx(a.from), cx(a.to), top - 1 - boxPad, Math.min(ARC_H - 4, 10 + 3 * Math.abs(a.to - a.from)), HEAD);
</script>

{#snippet drawing()}
	<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={svgStyle} role="img" aria-label={title ?? (values.length ? values.map((v) => v ?? '_').join(', ') : empty)}>
		{#if arcs.length}<ArrowMarkers {uid} prefix="cpv-strip" size={HEAD} />{/if}
		{#if title}<text class="cpv-title" x="1" y="11">{title}</text>{/if}

		{#each allBrackets as b, k (k)}
			{@const x1 = x(b.from)}
			{@const x2 = x(b.to) + W}
			{@const base = top - boxPad - arcH - levels[k] * LEVEL_H}
			<g class="strip-mk" data-mark={b.mark}>
				<path class="cpv-bracket" d={`M${x1} ${base - 4} V${base - 12} H${x2} V${base - 4}`} />
				{#if b.label}
					<text class="cpv-pointer" x={(x1 + x2) / 2} y={base - 15} text-anchor="middle">{b.label}</text>
				{/if}
			</g>
		{/each}

		{#each arcs as a, k (k)}
			{@const g = arc(a)}
			<g class="strip-mk" data-mark={a.mark}>
				<path class="cpv-edge" data-mark={a.mark} d={g.d} marker-end={arrowUrl(uid, a.mark, 'cpv-strip')} />
				{#if a.label}<text class="cpv-pointer" x={g.lx} y={g.ly} text-anchor="middle">{a.label}</text>{/if}
			</g>
		{/each}

		{#if box && values.length}
			<g class="strip-box" data-mark={box.mark ?? 'range'}>
				<rect
					x={x(box.from) - BOX_OUT}
					y={top - BOX_OUT}
					width={(box.to - box.from + 1) * (W + GAP) - GAP + 2 * BOX_OUT}
					height={H + 2 * BOX_OUT}
					rx="9"
				/>
			</g>
		{/if}
		{#if values.length === 0}
			<g class="strip-empty">
				<rect x={x(0)} y={top} width={emptyW} height={H} rx="7" />
				<text class="cpv-sub" x={x(0) + emptyW / 2} y={top + H / 2 + 4} text-anchor="middle">{empty}</text>
			</g>
		{/if}
		{#each values as value, i (i)}
			<g data-mark={marks[i]}>
				<rect class="cpv-shape" class:pending={value === null} x={x(i)} y={top} width={W} height={H} rx="7" />
				{#if value !== null}
					<text class="cpv-text" x={cx(i)} y={top + (subs?.[i] !== undefined ? 18 : H / 2 + 5)} text-anchor="middle">{value}</text>
				{/if}
				{#if subs?.[i] !== undefined}
					<text class="cpv-sub" x={cx(i)} y={top + 32} text-anchor="middle">{subs[i]}</text>
				{/if}
			</g>
			{#if indexBase !== null}
				<text class="cpv-sub" x={cx(i)} y={top + H + 12} text-anchor="middle">{i + indexBase}</text>
			{/if}
		{/each}

		{#each pointers as p, k (k)}
			{@const y0 = top + H + belowH + 2}
			{@const ty = y0 + 24 + 14 * pointerRows[k]}
			<g class="strip-mk" data-mark={p.mark}>
				{#if pointerRows[k] === 0}
					<path class="cpv-pointer-line" d={`M${cx(p.at)} ${y0 + 6} V${y0 + 12}`} />
					<path class="cpv-pointer-head" d={`M${cx(p.at)} ${y0} L${cx(p.at) + 4.5} ${y0 + 7} L${cx(p.at) - 4.5} ${y0 + 7} z`} />
				{/if}
				<text class="cpv-pointer" x={cx(p.at)} y={ty} text-anchor="middle">{p.label}</text>
			</g>
		{/each}
	</svg>
{/snippet}

{#snippet body()}
	{#if minScale === 0}
		{@render drawing()}
	{:else}
		<div class="cpv-scroll" class:cpv-fit={!minScale} use:scrollRegion>{@render drawing()}</div>
	{/if}
{/snippet}

{#if caption}
	<figure class="cpv-kit-figure">{@render body()}<figcaption>{caption}</figcaption></figure>
{:else}
	{@render body()}
{/if}

<style>
	.strip-mk[data-mark] .cpv-bracket {
		stroke: var(--cp-mark-color);
	}
	.strip-mk[data-mark] .cpv-pointer {
		fill: var(--cp-mark-ink); /* text: the 4.5:1 ink of the mark (theme.css) */
	}
	.strip-mk[data-mark] .cpv-pointer-head {
		fill: var(--cp-mark-color);
	}
	.strip-mk[data-mark] .cpv-pointer-line {
		stroke: var(--cp-mark-color);
	}
	.pending {
		fill: none;
		stroke-dasharray: 4 3;
		filter: none;
	}
	.strip-box rect {
		fill: color-mix(in srgb, var(--cp-mark-color, var(--sl-color-accent)) 14%, transparent);
		stroke: var(--cp-mark-color, var(--sl-color-accent));
		stroke-width: 1.4;
	}
	.strip-empty rect {
		fill: none;
		stroke: var(--cp-viz-border);
		stroke-dasharray: 4 3;
	}
</style>
