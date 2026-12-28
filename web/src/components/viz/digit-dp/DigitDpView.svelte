<script lang="ts">
	/** One step of the digit DP model: bound, prefix, the digits tried, the memo table, legend. Pure SVG + HTML, no client JS needed. */
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import Legend from '../kit/Legend.svelte';
	import type { Mark } from '../kit/marks';
	import type { Lang } from '../kit/types';
	import { MEMO_COLS, stateName, type ChoiceStatus, type DigitDpState, type Rule } from './digit-dp';

	let { s, lang = 'en', rule = 'adj', showLegend = true }: { s: DigitDpState; lang?: Lang; rule?: Rule; showLegend?: boolean } = $props();

	const T = {
		en: {
			boundStrip: 'Upper bound x',
			prefixStrip: 'Prefix so far',
			tightLabel: 'tight',
			tryDigits: (s: DigitDpState) => `${stateName(s.pos, s.tight, s.started, s.prev)}: try dig = 0..${s.limit}`,
			start: 'solve(0, 1, 0, 10) is called first',
			memo: 'memo[pos][state]',
			memoNote: 'Columns: ∅ = free, only leading zeros so far (started = 0, prev = 10); 0–9 = free (tight = 0) with prev = that digit. T = the one tight call at this position: its value is shown, but the template does not store it.',
			current: 'current state / digit',
			stack: 'on the call stack (waiting)',
			hit: 'memo hit (reused)',
			done: 'computed and stored',
			pruned: 'skipped: equals prev',
			over: 'above limit',
			result: 'Answer',
		},
		vi: {
			boundStrip: 'Cận trên x',
			prefixStrip: 'Tiền tố đã chọn',
			tightLabel: 'tight',
			tryDigits: (s: DigitDpState) => `${stateName(s.pos, s.tight, s.started, s.prev)}: thử dig = 0..${s.limit}`,
			start: 'Gọi solve(0, 1, 0, 10) đầu tiên',
			memo: 'memo[pos][trạng thái]',
			memoNote: 'Các cột: ∅ = tự do, mới chỉ có số 0 đứng đầu (started = 0, prev = 10); 0–9 = tự do (tight = 0) với prev là chữ số đó. T = lời gọi tight duy nhất ở vị trí này: chỉ hiện giá trị, template không lưu nó.',
			current: 'trạng thái / chữ số đang xét',
			stack: 'đang chờ trên ngăn xếp đệ quy',
			hit: 'lấy lại từ memo',
			done: 'đã tính và lưu',
			pruned: 'bỏ qua: bằng prev',
			over: 'vượt quá limit',
			result: 'Kết quả',
		},
	};
	const text = $derived(T[lang]);

	const colHeaders = ['T', '∅', ...Array.from({ length: 10 }, (_, d) => String(d))];

	function memoView(s: DigitDpState) {
		const rows = s.memo.map((row, r) => row.map((v, c) => (v !== null ? v : s.stack.includes(`${r},${c}`) ? '…' : '')));
		const marks: Record<string, Mark> = {};
		s.memo.forEach((row, r) =>
			row.forEach((v, c) => {
				if (v !== null && c > 0) marks[`${r},${c}`] = 'done';
			}),
		);
		for (const k of s.stack) marks[k] = 'candidate';
		for (const k of s.hits) marks[k] = 'visited';
		if (s.current && s.result === null) marks[s.current] = 'active';
		return { rows, marks };
	}

	const choiceMark: Record<ChoiceStatus, Mark | undefined> = {
		todo: undefined,
		over: 'muted',
		pruned: 'bad',
		hit: 'visited',
		base: 'done',
		calc: 'done',
		running: 'active',
	};
	function choiceView(s: DigitDpState) {
		const marks: Record<number, Mark | undefined> = {};
		const subs = s.choices.map((c) => {
			marks[c.d] = choiceMark[c.status];
			if (c.status === 'pruned') return '✗';
			if (c.status === 'running') return '…';
			if (c.val !== undefined) return `+${c.val}`;
			return '';
		});
		return { values: s.choices.map((c) => c.d), marks, subs };
	}

	function prefixView(s: DigitDpState) {
		const n = s.bound.length;
		const firstReal = s.prefix.findIndex((d) => d !== 0);
		const marks: Record<number, Mark | undefined> = {};
		const values = Array.from({ length: n }, (_, i) => {
			if (i < s.prefix.length) {
				if (firstReal === -1 || i < firstReal) marks[i] = 'muted';
				return s.prefix[i];
			}
			if (i === s.pos && s.result === null) {
				marks[i] = 'active';
				return '?';
			}
			return '·';
		});
		return { values, marks };
	}

	const n = $derived(s.bound.length);
	const pre = $derived(prefixView(s));
	const ch = $derived(choiceView(s));
	const memo = $derived(memoView(s));

	const legendItems = $derived(
		[
			{ mark: 'active' as Mark, label: text.current },
			{ mark: 'candidate' as Mark, label: text.stack },
			{ mark: 'visited' as Mark, label: text.hit },
			{ mark: 'done' as Mark, label: text.done },
			...(rule === 'adj' ? [{ mark: 'bad' as Mark, label: text.pruned }] : []),
			{ mark: 'muted' as Mark, label: text.over },
		],
	);
</script>

<div class="cpv-stack view">
	<div class="cpv-row">
		<div class="strip">
			<ArrayStrip
				title={text.boundStrip}
				values={s.bound}
				marks={s.result === null ? { [s.pos]: 'active' } : {}}
				pointers={s.result === null ? [{ at: s.pos, label: `pos = ${s.pos}` }] : []}
				bracket={s.tight && s.prefix.length > 0 && s.result === null ? [0, s.prefix.length - 1] : null}
				bracketLabel={text.tightLabel}
				cellWidth={44}
			/>
		</div>
		<div class="strip">
			<ArrayStrip title={text.prefixStrip} values={pre.values} marks={pre.marks} cellWidth={44} />
		</div>
		{#if s.result !== null}
			<div class="answer" role="status">
				<span>{text.result}</span>
				<strong>{s.result}</strong>
			</div>
		{/if}
	</div>

	{#if s.choices.length}
		<ArrayStrip title={text.tryDigits(s)} values={ch.values} marks={ch.marks} subs={ch.subs} indexBase={null} cellWidth={40} minScale={0.75} />
	{:else}
		<p class="hint">{text.start}</p>
	{/if}

	<div>
		<div class="wide">
		<Matrix
			title={text.memo}
			rows={memo.rows}
			rowHeaders={Array.from({ length: n }, (_, r) => `pos ${r}`)}
			{colHeaders}
			marks={memo.marks}
			cellWidth={MEMO_COLS > 10 ? 38 : 40}
			cellHeight={30}
			minScale={0.75}
		/>
		</div>
		<p class="note">{text.memoNote}</p>
	</div>
	{#if showLegend}<Legend {lang} items={legendItems} />{/if}
</div>

<style>
	/* The memo table may be wider than a phone: it scrolls on its own, the text keeps the page width. */
	.view {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.wide {
		overflow-x: auto;
	}
	.strip {
		flex: 0 1 auto;
		min-width: 9rem;
	}
	.answer {
		display: grid;
		align-content: center;
		justify-items: start;
		gap: 0.1rem;
		padding: 0.5rem 0.9rem;
		border-radius: var(--cp-radius);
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
	.hint,
	.note {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-2);
	}
	.note {
		margin-top: 0.35rem;
	}
</style>
