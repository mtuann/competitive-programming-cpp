<script lang="ts">
	import type { Mark } from './marks';

	interface Pointer {
		/** Cell index (in the same numbering as `values`, i.e. 0-based position in the array). */
		at: number;
		label: string;
	}

	interface Props {
		values: (string | number)[];
		/** Mark per 0-based position. */
		marks?: Record<number, Mark | undefined>;
		/** Number shown under cell 0 (0 or 1). Use null to hide indices. */
		indexBase?: number | null;
		/** Named pointers drawn under the cells (e.g. lo / mid / hi). Several pointers may share a cell. */
		pointers?: Pointer[];
		/** Inclusive 0-based range drawn as a bracket above the cells. */
		bracket?: [number, number] | null;
		bracketLabel?: string;
		title?: string;
		/** Small text under each value (e.g. a second array). */
		subs?: (string | number | undefined)[];
		cellWidth?: number;
	}

	let {
		values,
		marks = {},
		indexBase = 0,
		pointers = [],
		bracket = null,
		bracketLabel = '',
		title,
		subs,
		cellWidth,
	}: Props = $props();

	const GAP = 6;
	const H = 40;
	const widest = $derived(Math.max(1, ...values.map((v) => String(v).length)));
	const W = $derived(cellWidth ?? Math.max(40, 14 + widest * 9));
	const titleH = $derived(title ? 18 : 0);
	const bracketH = $derived(bracket ? 22 : 0);
	const top = $derived(titleH + bracketH + 2);
	const indexH = $derived(indexBase === null ? 0 : 16);
	const pointerRows = $derived.by(() => {
		// stack pointers that share a cell
		const rows = new Map<number, number>();
		return pointers.map((p) => {
			const r = rows.get(p.at) ?? 0;
			rows.set(p.at, r + 1);
			return r;
		});
	});
	const pointerH = $derived(pointers.length ? 22 + 14 * Math.max(0, ...pointerRows) : 0);
	const width = $derived(values.length * (W + GAP) - GAP + 2);
	const height = $derived(top + H + indexH + pointerH + 2);
	const cx = (i: number) => 1 + i * (W + GAP) + W / 2;
</script>

<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={`max-width:${width}px`} role="img" aria-label={title ?? values.join(', ')}>
	{#if title}<text class="cpv-title" x="1" y="11">{title}</text>{/if}

	{#if bracket}
		{@const x1 = 1 + bracket[0] * (W + GAP)}
		{@const x2 = 1 + bracket[1] * (W + GAP) + W}
		<path class="cpv-bracket" d={`M${x1} ${top - 4} V${top - 12} H${x2} V${top - 4}`} />
		{#if bracketLabel}
			<text class="cpv-pointer" x={(x1 + x2) / 2} y={top - 15} text-anchor="middle">{bracketLabel}</text>
		{/if}
	{/if}

	{#each values as value, i (i)}
		<g data-mark={marks[i]}>
			<rect class="cpv-shape" x={1 + i * (W + GAP)} y={top} width={W} height={H} rx="7" />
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
		{@const ty = y0 + 18 + 14 * pointerRows[k]}
		{#if pointerRows[k] === 0}
			<path class="cpv-pointer-line" d={`M${cx(p.at)} ${y0 + 8} L${cx(p.at) - 4} ${y0 + 2} M${cx(p.at)} ${y0 + 8} V${y0} M${cx(p.at)} ${y0 + 8} L${cx(p.at) + 4} ${y0 + 2}`} transform={`rotate(180 ${cx(p.at)} ${y0 + 4})`} />
		{/if}
		<text class="cpv-pointer" x={cx(p.at)} y={ty} text-anchor="middle">{p.label}</text>
	{/each}
</svg>
