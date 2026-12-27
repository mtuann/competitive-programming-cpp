<script lang="ts">
	/**
	 * Draws one BitsState: bit columns (highest bit on the left), one row per number, optional extra cells
	 * and an optional array strip. Pure render: works server-side without client:*.
	 */
	import { scrollRegion } from '../../kit/scroll-region';
	import { svgFit } from '../../kit/fit';
	import '../../kit/kit.css';
	import ArrayStrip from '../../kit/ArrayStrip.svelte';
	import type { Lang } from '../../kit/types';
	import { bitsText } from './labels';
	import { bitAt, bitMark, type BitsState } from './bits';

	interface Props {
		state: BitsState;
		lang?: Lang;
		label?: string;
	}
	let { state: s, lang = 'en', label }: Props = $props();
	const text = $derived(bitsText[lang]);

	const BW = 28;
	const BH = 28;
	const BG = 3;
	const RG = 7;
	const showWeights = $derived(s.weights !== false && s.width <= 10);
	const titleH = $derived(s.title ? 20 : 0);
	const headH = $derived(showWeights ? 33 : 17);
	const labelW = $derived(14 + Math.max(2, ...s.rows.map((r) => r.label.length)) * 7.4);
	const notes = $derived(s.rows.map((r) => (r.note === undefined ? String(r.value) : String(r.note))));
	const hasNotes = $derived(notes.some((n) => n !== ''));
	const noteW = $derived(hasNotes ? Math.max(30, 14 + Math.max(...notes.map((n) => n.length)) * 8) : 0);
	const nCells = $derived(Math.max(0, ...s.rows.map((r) => r.cells?.length ?? 0)));
	const cellW = $derived(
		Math.max(34, 14 + Math.max(1, ...s.rows.flatMap((r) => (r.cells ?? []).map((c) => String(c).length)), ...(s.cellHeaders ?? []).map((h) => h.length * 0.85)) * 8.5),
	);
	const bitsX = $derived(labelW);
	const noteX = $derived(bitsX + s.width * (BW + BG) + 6);
	const cellsX = $derived(noteX + noteW + (hasNotes ? 8 : 0));
	const width = $derived(cellsX + nCells * (cellW + BG) + 2);
	const rowY = (k: number) => titleH + headH + k * (BH + RG) + 2;
	const height = $derived(rowY(s.rows.length) - RG + 2);
	/** Column of bit position i (bit width-1 is the leftmost column). */
	const colX = (i: number) => bitsX + (s.width - 1 - i) * (BW + BG);
	const positions = $derived(Array.from({ length: s.width }, (_, k) => s.width - 1 - k));
</script>

<div class="bits">
	<div class="cpv-scroll cpv-fit" use:scrollRegion>
	<svg class="cpv-svg" viewBox={`0 0 ${width} ${height}`} style={svgFit(width)} role="img" aria-label={label ?? s.title ?? text.table}>
		{#if s.title}<text class="cpv-title" x="1" y="12">{s.title}</text>{/if}
		<!-- bit-position header: index i, and 2^i -->
		<text class="cpv-sub" x={labelW - 8} y={titleH + 12} text-anchor="end">{text.bit}</text>
		{#each positions as i (i)}
			<text class="cpv-sub" x={colX(i) + BW / 2} y={titleH + 12} text-anchor="middle">{i}</text>
			{#if showWeights}
				<text class="cpv-sub weight" x={colX(i) + BW / 2} y={titleH + 27} text-anchor="middle">{2 ** i}</text>
			{/if}
		{/each}
		{#if s.cellHeaders}
			{#each s.cellHeaders as h, k (k)}
				<text class="cpv-sub" x={cellsX + k * (cellW + BG) + cellW / 2} y={titleH + headH - 6} text-anchor="middle">{h}</text>
			{/each}
		{/if}
		<!-- focus bands behind whole bit columns -->
		{#each Object.entries(s.colMarks ?? {}) as [pos, m] (pos)}
			<g data-mark={m}>
				<rect class="cpv-shape band" x={colX(Number(pos)) - 2} y={titleH + 1} width={BW + 4} height={height - titleH - 1} rx="7" />
			</g>
		{/each}
		{#each s.rows as row, k (k)}
			{@const y = rowY(k)}
			<g class:muted-row={row.muted} data-mark={row.muted ? 'muted' : undefined}>
				{#if row.result}
					<line class="rule" x1={bitsX - 4} x2={noteX + noteW} y1={y - RG / 2 - 0.5} y2={y - RG / 2 - 0.5} />
				{/if}
				<g data-mark={row.mark}>
					{#if row.mark}
						<rect class="cpv-shape" x="1" y={y + 2} width={labelW - 6} height={BH - 4} rx="6" />
					{/if}
					<text class="cpv-text label" x={row.mark ? (labelW - 4) / 2 : labelW - 8} y={y + BH / 2 + 4} text-anchor={row.mark ? 'middle' : 'end'}>{row.label}</text>
				</g>
				{#each positions as i (i)}
					{@const on = bitAt(row.value, i) === 1}
					<g data-mark={bitMark(row, i, s.colMarks)} class:zero={!on}>
						<rect class="cpv-shape" x={colX(i)} y={y} width={BW} height={BH} rx="5" />
						<text class="cpv-text" x={colX(i) + BW / 2} y={y + BH / 2 + 5} text-anchor="middle">{on ? 1 : 0}</text>
					</g>
				{/each}
				{#if hasNotes && notes[k] !== ''}
					<g data-mark={row.mark}>
						<rect class="cpv-shape" x={noteX} y={y} width={noteW} height={BH} rx="6" />
						<text class="cpv-text" x={noteX + noteW / 2} y={y + BH / 2 + 5} text-anchor="middle" style="font-size: 13px">{notes[k]}</text>
					</g>
				{/if}
				{#each row.cells ?? [] as c, j (j)}
					<g data-mark={row.cellMarks?.[j]}>
						<rect class="cpv-shape" x={cellsX + j * (cellW + BG)} y={y} width={cellW} height={BH} rx="6" />
						<text class="cpv-text" x={cellsX + j * (cellW + BG) + cellW / 2} y={y + BH / 2 + 5} text-anchor="middle" style="font-size: 13px">{c}</text>
					</g>
				{/each}
			</g>
		{/each}
	</svg>
	</div>
	{#if s.strip && s.strip.values.length}
		<ArrayStrip title={s.strip.title} values={s.strip.values} marks={s.strip.marks ?? {}} subs={s.strip.subs} indexBase={null} />
	{/if}
</div>

<style>
	.bits {
		display: grid;
		gap: 0.9rem;
		margin: 0;
	}
	.bits > :global(*) {
		margin: 0;
	}
	.label {
		font-size: 12.5px;
	}
	.weight {
		opacity: 0.75;
	}
	.zero > .cpv-text {
		fill-opacity: 0.45;
	}
	.zero:not([data-mark]) > .cpv-shape {
		fill-opacity: 0.5;
	}
	.band {
		filter: none;
		stroke-width: 1.2;
	}
	.rule {
		stroke: var(--sl-color-gray-3);
		stroke-width: 1.5;
	}
</style>
