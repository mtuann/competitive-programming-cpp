<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/dp/broken-profile-domino-tiling.cpp?raw';
	import { bit, brokenProfile, EXAMPLE_COLS, EXAMPLE_ROWS, extractCode, MAX_LARGE, MAX_SMALL, maskBin, messages, type ProfileState } from './broken-profile';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			rows: 'Rows',
			cols: 'Columns',
			limit: `the smaller side ≤ ${MAX_SMALL}, the larger ≤ ${MAX_LARGE}`,
			board: 'Board (column by column)',
			col: 'col',
			cur: 'cur',
			next: 'next',
			dp: 'dp[c][mask]',
			dpNote: 'Ways to fill columns 0..c−1 completely so that exactly the rows in mask stick into column c. mask is in binary as in the code: the rightmost digit is row 0.',
			result: 'Tilings',
			current: 'current cell / mask',
			fromLeft: 'covered from the left · mask already expanded',
			horiz: 'horizontal domino → next_mask',
			final: 'vertical domino · finished column',
			todo: 'cells still to fill',
		},
		vi: {
			rows: 'Số hàng',
			cols: 'Số cột',
			limit: `cạnh nhỏ ≤ ${MAX_SMALL}, cạnh lớn ≤ ${MAX_LARGE}`,
			board: 'Bảng (lấp từng cột)',
			col: 'cột',
			cur: 'cur',
			next: 'next',
			dp: 'dp[c][mask]',
			dpNote: 'Số cách lấp kín cột 0..c−1 sao cho đúng các hàng trong mask lấn sang cột c. mask viết ở hệ nhị phân như trong code: chữ số bên phải nhất là hàng 0.',
			result: 'Số cách lát',
			current: 'ô / mask đang xét',
			fromLeft: 'bị phủ từ bên trái · mask đã mở rộng',
			horiz: 'domino nằm ngang → next_mask',
			final: 'domino đứng · cột đã lấp xong',
			todo: 'ô còn phải lấp',
		},
	};
	const text = $derived(T[lang]);
	const code = extractCode(template);
	const HASH_KEY = '#broken-profile=';

	const okSize = (r: number, c: number) =>
		Number.isInteger(r) && Number.isInteger(c) && r >= 1 && c >= 1 && Math.min(r, c) <= MAX_SMALL && Math.max(r, c) <= MAX_LARGE;

	let rows = $state(EXAMPLE_ROWS);
	let cols = $state(EXAMPLE_COLS);
	let rowsIn = $state(EXAMPLE_ROWS);
	let colsIn = $state(EXAMPLE_COLS);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const steps = $derived(collect(brokenProfile(rows, cols, code)));

	function apply() {
		const r = Number(rowsIn);
		const c = Number(colsIn);
		if (!okSize(r, c)) {
			inputError = true;
			return;
		}
		inputError = false;
		rows = r;
		cols = c;
	}
	function randomize() {
		const small = 2 + Math.floor(Math.random() * 2);
		const large = 2 + Math.floor(Math.random() * 4);
		const [r, c] = Math.random() < 0.5 ? [small, large] : [large, small];
		rows = rowsIn = r;
		cols = colsIn = c;
		inputError = false;
	}
	function example() {
		rows = rowsIn = EXAMPLE_ROWS;
		cols = colsIn = EXAMPLE_COLS;
		inputError = false;
	}
	async function share() {
		const url = `${location.origin}${location.pathname}${HASH_KEY}${rows}x${cols}~${currentIndex}`;
		history.replaceState(null, '', url);
		try {
			await navigator.clipboard.writeText(url);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			/* clipboard may be unavailable; the URL bar still has the link */
		}
	}
	onMount(() => {
		if (!location.hash.startsWith(HASH_KEY)) return;
		const [size, stepPart] = decodeURIComponent(location.hash.slice(HASH_KEY.length)).split('~');
		const [r, c] = (size ?? '').split('x').map(Number);
		if (okSize(r, c)) {
			rows = rowsIn = r;
			cols = colsIn = c;
		}
		startIndex = Number(stepPart) || 0;
	});

	// ---- board geometry
	const CELL = 44;
	const GAP = 4;
	const LEFT = 30;
	const TOP = 22;
	const BIT = 26;
	const cx = (c: number) => LEFT + c * (CELL + GAP);
	const cy = (r: number) => TOP + r * (CELL + GAP);

	function boardView(s: ProfileState) {
		const resolved = new Set<number>();
		const inCol = s.col < s.w && s.curMask !== null;
		if (inCol) {
			for (let r = 0; r < s.h; r++) if (bit(s.curMask!, r)) resolved.add(r);
			for (const p of s.placed) {
				resolved.add(p.row);
				if (p.kind === 'v') resolved.add(p.row + 1);
			}
		}
		const cellMark = (r: number, c: number): Mark | undefined => {
			if (c < s.col) return 'done';
			if (c === s.col && inCol && !resolved.has(r)) return r === s.row ? 'active' : 'range';
			return undefined;
		};
		return { cellMark };
	}

	function dpView(s: ProfileState) {
		const rowsV = s.dp.map((row) => row.map((v) => (v === null ? '' : v === 0 ? '·' : v)));
		const marks: Record<string, Mark> = {};
		if (s.reading !== null) {
			for (let m = 0; m < s.reading; m++) if ((s.dp[s.col][m] ?? 0) > 0) marks[`${s.col},${m}`] = 'visited';
			marks[`${s.col},${s.reading}`] = 'active';
		}
		if (s.added !== null) marks[`${s.col + 1},${s.added}`] = 'candidate';
		if (s.result !== null) marks[`${s.w},0`] = 'done';
		return { rows: rowsV, marks };
	}
</script>

<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{text.rows}</span>
			<input type="number" min="1" max={MAX_LARGE} bind:value={rowsIn} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.cols}</span>
			<input type="number" min="1" max={MAX_LARGE} bind:value={colsIn} aria-invalid={inputError} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{labels.invalidInput}: {text.limit}</p>{/if}
	{/snippet}

	{#snippet visual(s: ProfileState)}
		{@const b = boardView(s)}
		{@const d = dpView(s)}
		{@const inCol = s.col < s.w && s.curMask !== null}
		{@const bitsX = cx(s.w) + 14}
		{@const width = bitsX + 2 * BIT + 10}
		{@const height = cy(s.h) + 4}
		<div class="cpv-stack">
			<div class="cpv-row">
				<svg class="cpv-svg board" viewBox={`0 0 ${width} ${height}`} style={`max-width:${width}px`} role="img" aria-label={text.board}>
					<!-- column headers -->
					{#each Array.from({ length: s.w }, (_, c) => c) as c (c)}
						<text class={c === s.col && s.result === null ? 'cpv-pointer' : 'cpv-sub'} x={cx(c) + CELL / 2} y={TOP - 8} text-anchor="middle">{c === s.col && s.result === null ? `▼ ${text.col} ${c}` : c}</text>
					{/each}
					<!-- row headers -->
					{#each Array.from({ length: s.h }, (_, r) => r) as r (r)}
						<text class={inCol && r === s.row ? 'cpv-pointer' : 'cpv-sub'} x={LEFT - 8} y={cy(r) + CELL / 2 + 4} text-anchor="end">{inCol && r === s.row ? '▶' : `r${r}`}</text>
					{/each}
					<!-- cells -->
					{#each Array.from({ length: s.h }, (_, r) => r) as r (r)}
						{#each Array.from({ length: s.w }, (_, c) => c) as c (c)}
							<g data-mark={b.cellMark(r, c)}>
								<rect class="cpv-shape" x={cx(c)} y={cy(r)} width={CELL} height={CELL} rx="6" />
							</g>
						{/each}
					{/each}
					<!-- dominoes in the current column -->
					{#if inCol}
						{#each Array.from({ length: s.h }, (_, r) => r) as r (r)}
							{#if bit(s.curMask!, r)}
								<g data-mark="visited">
									<rect class="cpv-shape domino" x={cx(s.col) - CELL / 2} y={cy(r) + 6} width={CELL * 1.5 - 6} height={CELL - 12} rx="9" />
									<text class="cpv-text" x={cx(s.col) - 4} y={cy(r) + CELL / 2 + 5} text-anchor="middle">→</text>
								</g>
							{/if}
						{/each}
						{#each s.placed as p (p.kind + p.row)}
							{#if p.kind === 'h'}
								<g data-mark="candidate">
									<rect class="cpv-shape domino" x={cx(s.col) + 6} y={cy(p.row) + 6} width={2 * CELL + GAP - 12} height={CELL - 12} rx="9" />
								</g>
							{:else}
								<g data-mark="done">
									<rect class="cpv-shape domino" x={cx(s.col) + 6} y={cy(p.row) + 6} width={CELL - 12} height={2 * CELL + GAP - 12} rx="9" />
								</g>
							{/if}
						{/each}
					{/if}
					<!-- mask bits, one per row -->
					{#if inCol}
						<text class="cpv-sub" x={bitsX + BIT / 2} y={TOP - 8} text-anchor="middle">{text.cur}</text>
						<text class="cpv-sub" x={bitsX + BIT * 1.5 + 4} y={TOP - 8} text-anchor="middle">{text.next}</text>
						{#each Array.from({ length: s.h }, (_, r) => r) as r (r)}
							{@const cb = bit(s.curMask!, r)}
							{@const nb = bit(s.nextMask, r)}
							<g data-mark={cb ? 'visited' : undefined}>
								<rect class="cpv-shape" x={bitsX} y={cy(r) + 8} width={BIT} height={CELL - 16} rx="5" />
								<text class="cpv-text bit" x={bitsX + BIT / 2} y={cy(r) + CELL / 2 + 4} text-anchor="middle">{cb}</text>
							</g>
							<g data-mark={nb ? 'candidate' : undefined}>
								<rect class="cpv-shape" x={bitsX + BIT + 4} y={cy(r) + 8} width={BIT} height={CELL - 16} rx="5" />
								<text class="cpv-text bit" x={bitsX + BIT * 1.5 + 4} y={cy(r) + CELL / 2 + 4} text-anchor="middle">{nb}</text>
							</g>
						{/each}
					{/if}
				</svg>
				{#if s.result !== null}
					<div class="answer" role="status">
						<span>{text.result}</span>
						<strong>{s.result}</strong>
					</div>
				{/if}
			</div>

			<div>
				<Matrix
					title={text.dp}
					rows={d.rows}
					rowHeaders={s.dp.map((_, c) => `c=${c}`)}
					colHeaders={Array.from({ length: 1 << s.h }, (_, m) => maskBin(m, s.h))}
					marks={d.marks}
					cellHeight={30}
				/>
				<p class="note">{text.dpNote}</p>
			</div>
			<Legend
				{lang}
				items={[
					{ mark: 'active', label: text.current },
					{ mark: 'visited', label: text.fromLeft },
					{ mark: 'candidate', label: text.horiz },
					{ mark: 'done', label: text.final },
					{ mark: 'range', label: text.todo },
				]}
			/>
		</div>
	{/snippet}
</Player>

<style>
	.board {
		flex: 0 1 auto;
	}
	.domino {
		filter: none;
	}
	.bit {
		font-size: 12px;
	}
	.answer {
		display: grid;
		align-content: center;
		justify-items: start;
		gap: 0.1rem;
		padding: 0.5rem 0.9rem;
		border-radius: 0.6rem;
		background: var(--cp-mark-done);
		color: var(--cp-mark-done-text);
		align-self: center;
	}
	.answer span {
		font-size: var(--sl-text-xs);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.answer strong {
		font-size: 1.5rem;
		font-family: var(--sl-font-mono);
		line-height: 1.1;
	}
	.note {
		margin: 0.35rem 0 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
</style>
