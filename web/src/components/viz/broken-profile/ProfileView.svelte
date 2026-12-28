<script lang="ts">
	/**
	 * One state of the cell-by-cell broken profile: the board (processed cells, the current cell, the n profile
	 * cells with their bits, the domino of each transition, a dashed ghost column m outside the board), the mask
	 * bits, and the dp / nxt rows over all 2^n profiles. Pure SVG + Matrix: renders server-side.
	 */
	import { scrollRegion } from '../kit/scroll-region';
	import { svgFit } from '../kit/fit';
	import '../kit/kit.css';
	import Matrix from '../kit/Matrix.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import { bit, maskBin, profileCells, type ProfileState } from './broken-profile';

	let { state: s, lang = 'en', showTable = true }: { state: ProfileState; lang?: Lang; showTable?: boolean } = $props();

	const T = {
		en: { board: 'Board and profile', mask: 'profile', bitWord: 'bit', out: 'outside', dp: 'dp', nxt: 'nxt', dpEnd: 'dp', table: 'DP values by profile' },
		vi: { board: 'Bảng và biên', mask: 'biên', bitWord: 'bit', out: 'ngoài bảng', dp: 'dp', nxt: 'nxt', dpEnd: 'dp', table: 'Giá trị DP theo biên' },
	};
	const text = $derived(T[lang]);

	const CELL = 40;
	const GAP = 4;
	const LEFT = 26;
	const TOP = 20;
	const cx = (c: number) => LEFT + c * (CELL + GAP);
	const cy = (r: number) => TOP + r * (CELL + GAP);

	/** Position of the profile: the next cell to process (as index k = j·n + i). */
	const k = $derived(
		s.phase === 'start' ? 0 : s.phase === 'cell' ? s.j * s.n + s.i : s.phase === 'swap' ? s.j * s.n + s.i + 1 : s.n * s.m,
	);
	const pi = $derived(k % s.n);
	const pj = $derived(Math.floor(k / s.n));
	const prof = $derived(profileCells(s.n, pi, pj));
	const profKey = $derived(new Set(prof.map(([r, c]) => `${r},${c}`)));
	/** Bits shown on the profile cells: the expanded mask in a cell step, the single answer profile 0 at the end. */
	const shownMask = $derived(s.phase === 'cell' ? s.mask : s.phase === 'start' || s.phase === 'done' ? 0 : null);

	function cellMark(r: number, c: number): Mark | undefined {
		const idx = c * s.n + r;
		if (s.phase === 'cell' && r === s.i && c === s.j) return 'active';
		if (profKey.has(`${r},${c}`)) {
			if (shownMask === null) return 'range';
			return bit(shownMask, r) ? 'candidate' : 'range';
		}
		if (idx < k) return 'visited';
		return undefined;
	}
	function cellText(r: number, c: number): string {
		if (!profKey.has(`${r},${c}`) || shownMask === null) return '';
		return String(bit(shownMask, r));
	}
	const cols = $derived(s.m + 1);
	const bitsX = $derived(cx(cols) + 10);
	const width = $derived(bitsX + 70);
	const height = $derived(cy(s.n) + 4);

	// dp / nxt table
	const size = $derived(1 << s.n);
	const show = (v: number) => (v === 0 ? '·' : v);
	const tableRows = $derived(
		s.phase === 'cell' && s.nxt ? [s.dp.map(show), s.nxt.map(show)] : [s.dp.map(show)],
	);
	const tableMarks = $derived.by(() => {
		const mk: Record<string, Mark> = {};
		if (s.phase === 'cell' && s.mask !== null) {
			mk[`0,${s.mask}`] = 'active';
			for (const t of s.targets) mk[`1,${t.to}`] = t.bad ? 'bad' : 'done';
		}
		if (s.phase === 'done') {
			mk['0,0'] = 'done';
			for (let x = 1; x < size; x++) if (s.dp[x] > 0) mk[`0,${x}`] = 'bad';
		}
		return mk;
	});
</script>

<div class="profile-view">
	<div class="cpv-scroll cpv-fit" use:scrollRegion>
	<svg class="cpv-svg board" viewBox={`0 0 ${width} ${height}`} style={svgFit(width)} role="img" aria-label={text.board}>
		{#each Array.from({ length: cols }, (_, c) => c) as c (c)}
			<text class={c === s.m ? 'cpv-sub' : s.phase === 'cell' && c === s.j ? 'cpv-pointer' : 'cpv-sub'} x={cx(c) + CELL / 2} y={TOP - 7} text-anchor="middle">{c === s.m ? text.out : c}</text>
		{/each}
		{#each Array.from({ length: s.n }, (_, r) => r) as r (r)}
			<text class={s.phase === 'cell' && r === s.i ? 'cpv-pointer' : 'cpv-sub'} x={LEFT - 7} y={cy(r) + CELL / 2 + 4} text-anchor="end">{r}</text>
			{#each Array.from({ length: cols }, (_, c) => c) as c (c)}
				{@const ghost = c === s.m}
				{@const mk = cellMark(r, c)}
				{#if !ghost || mk}
					<g data-mark={mk}>
						<rect class="cpv-shape" class:ghost x={cx(c)} y={cy(r)} width={CELL} height={CELL} rx="6" />
						<text class="cpv-text" x={cx(c) + CELL / 2} y={cy(r) + CELL / 2 + 5} text-anchor="middle">{cellText(r, c)}</text>
					</g>
				{:else}
					<rect class="ghost-cell" x={cx(c)} y={cy(r)} width={CELL} height={CELL} rx="6" />
				{/if}
			{/each}
		{/each}
		<!-- the dominoes of the transitions taken from this profile -->
		{#if s.phase === 'cell'}
			{#each s.targets as t (t.kind)}
				{#if t.kind === 'H'}
					<g data-mark={t.bad ? 'bad' : 'done'}>
						<rect class="cpv-shape domino" x={cx(s.j) + 8} y={cy(s.i) + 12} width={2 * CELL + GAP - 16} height={CELL - 24} rx="7" />
					</g>
				{:else if t.kind === 'V'}
					<g data-mark={t.bad ? 'bad' : 'done'}>
						<rect class="cpv-shape domino" x={cx(s.j) + 12} y={cy(s.i) + 8} width={CELL - 24} height={2 * CELL + GAP - 16} rx="7" />
					</g>
				{/if}
			{/each}
		{/if}
		<!-- the profile bits, one per row -->
		{#if shownMask !== null}
			<text class="cpv-sub" x={bitsX + 30} y={TOP - 7} text-anchor="middle">{text.mask}</text>
			{#each Array.from({ length: s.n }, (_, r) => r) as r (r)}
				<g data-mark={bit(shownMask, r) ? 'candidate' : 'range'}>
					<rect class="cpv-shape" x={bitsX} y={cy(r) + 8} width={24} height={CELL - 16} rx="5" />
					<text class="cpv-text small" x={bitsX + 12} y={cy(r) + CELL / 2 + 4} text-anchor="middle">{bit(shownMask, r)}</text>
				</g>
				<text class="cpv-sub" x={bitsX + 30} y={cy(r) + CELL / 2 + 4}>{text.bitWord} {r}</text>
			{/each}
		{/if}
	</svg>
	</div>
	{#if showTable}
		<Matrix
			rows={tableRows}
			rowHeaders={s.phase === 'cell' ? [text.dp, text.nxt] : [text.dpEnd]}
			colHeaders={Array.from({ length: size }, (_, x) => maskBin(x, s.n))}
			marks={tableMarks}
				label={text.table}
			cellHeight={28}
			minScale={0.75}
		/>
	{/if}
	{#if shownMask !== null && s.phase === 'cell'}
		<p class="mask-line">{text.mask} = {maskBin(shownMask, s.n)}₂ = {shownMask}</p>
	{/if}
</div>

<style>
	.profile-view {
		display: grid;
		gap: 0.6rem;
		min-width: 0;
	}
	.board {
		max-width: 100%;
	}
	.ghost {
		stroke-dasharray: 4 3;
	}
	.ghost-cell {
		fill: none;
		stroke: var(--cp-viz-node-stroke);
		stroke-dasharray: 4 3;
		opacity: 0.6;
	}
	.domino {
		filter: none;
		opacity: 0.92;
	}
	.small {
		font-size: 12px;
	}
	.mask-line {
		margin: 0;
		font-family: var(--sl-font-mono);
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
</style>
