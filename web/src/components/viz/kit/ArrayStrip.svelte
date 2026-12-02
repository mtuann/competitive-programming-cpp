<script lang="ts">
	import { markStroke, rangeLevels, type Mark } from './marks';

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
		values: (string | number)[];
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
	const widest = $derived(Math.max(1, ...values.map((v) => String(v).length)));
	const W = $derived(cellWidth ?? Math.max(40, 14 + widest * 9));
	const allBrackets = $derived<Range[]>([...(bracket ? [{ from: bracket[0], to: bracket[1], label: bracketLabel }] : []), ...brackets]);
	const levels = $derived(rangeLevels(allBrackets));
	const nLevels = $derived(allBrackets.length ? Math.max(...levels) + 1 : 0);
	const titleH = $derived(title ? 18 : 0);
	const bracketH = $derived(nLevels ? 22 + (nLevels - 1) * LEVEL_H : 0);
	const arcH = $derived(arcs.length ? ARC_H : 0);
	const top = $derived(titleH + bracketH + arcH + 2);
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
	const width = $derived(values.length ? (offset + cells) * (W + GAP) - GAP + 2 : offset * (W + GAP) + emptyW + 2);
	const height = $derived(top + H + indexH + pointerH + 2);
	const x = (i: number) => 1 + (offset + i) * (W + GAP);
	const cx = (i: number) => x(i) + W / 2;
	const svgStyle = $derived(`max-width:${width}px${minScale ? `;min-width:${Math.ceil(width * minScale)}px` : ''}`);

	/** Quadratic arc over the row; ends HEAD before the target so the arrow tip lands on the cell top. */
	function arc(a: Range) {
		const xa = cx(a.from);
		const xb = cx(a.to);
		const yb = top - 1;
		const lift = Math.min(ARC_H - 4, 10 + 3 * Math.abs(a.to - a.from));
		const cy = yb - 2 * lift;
		const mx = (xa + xb) / 2;
		const len = Math.hypot(xb - mx, yb - cy) || 1;
		const ex = xb - ((xb - mx) / len) * HEAD;
		const ey = yb - ((yb - cy) / len) * HEAD;
		return { d: `M${xa} ${yb} Q${mx} ${cy} ${ex} ${ey}`, lx: mx, ly: yb - lift - 3 };
	}
</script>

{#snippet drawing()}
	<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={svgStyle} role="img" aria-label={title ?? (values.length ? values.join(', ') : empty)}>
		{#if arcs.length}
			<defs>
				{#each Object.entries(markStroke) as [m, color] (m)}
					<marker id={`cpv-strip-${uid}-${m}`} viewBox="0 0 10 10" refX="0" refY="5" markerUnits="userSpaceOnUse" markerWidth={HEAD} markerHeight={HEAD} orient="auto">
						<path d="M0 1 L10 5 L0 9 z" fill={color} />
					</marker>
				{/each}
			</defs>
		{/if}
		{#if title}<text class="cpv-title" x="1" y="11">{title}</text>{/if}

		{#each allBrackets as b, k (k)}
			{@const x1 = x(b.from)}
			{@const x2 = x(b.to) + W}
			{@const base = top - arcH - levels[k] * LEVEL_H}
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
				<path class="cpv-edge" data-mark={a.mark} d={g.d} marker-end={`url(#cpv-strip-${uid}-${a.mark ?? 'none'})`} />
				{#if a.label}<text class="cpv-pointer" x={g.lx} y={g.ly} text-anchor="middle">{a.label}</text>{/if}
			</g>
		{/each}

		{#if values.length === 0}
			<g class="strip-empty">
				<rect x={x(0)} y={top} width={emptyW} height={H} rx="7" />
				<text class="cpv-sub" x={x(0) + emptyW / 2} y={top + H / 2 + 4} text-anchor="middle">{empty}</text>
			</g>
		{/if}
		{#each values as value, i (i)}
			<g data-mark={marks[i]}>
				<rect class="cpv-shape" x={x(i)} y={top} width={W} height={H} rx="7" />
				<text class="cpv-text" x={cx(i)} y={top + (subs?.[i] !== undefined ? 18 : H / 2 + 5)} text-anchor="middle">{value}</text>
				{#if subs?.[i] !== undefined}
					<text class="cpv-sub" x={cx(i)} y={top + 32} text-anchor="middle">{subs[i]}</text>
				{/if}
			</g>
			{#if indexBase !== null}
				<text class="cpv-sub" x={cx(i)} y={top + H + 12} text-anchor="middle">{i + indexBase}</text>
			{/if}
		{/each}

		{#each pointers as p, k (k)}
			{@const y0 = top + H + indexH + 2}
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
	{#if minScale}
		<div class="cpv-scroll">{@render drawing()}</div>
	{:else}
		{@render drawing()}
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
	.strip-mk[data-mark] .cpv-pointer,
	.strip-mk[data-mark] .cpv-pointer-head {
		fill: var(--cp-mark-color);
	}
	.strip-mk[data-mark] .cpv-pointer-line {
		stroke: var(--cp-mark-color);
	}
	.strip-empty rect {
		fill: none;
		stroke: var(--cp-viz-border);
		stroke-dasharray: 4 3;
	}
</style>
