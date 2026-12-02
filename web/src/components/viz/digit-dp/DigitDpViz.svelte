<script lang="ts">
	import { onMount } from 'svelte';
	import Player from '../kit/Player.svelte';
	import ArrayStrip from '../kit/ArrayStrip.svelte';
	import Matrix from '../kit/Matrix.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Mark } from '../kit/marks';
	import { collect, type Lang } from '../kit/types';
	import template from '../../../../../templates/dp/digit-dp-skeleton.cpp?raw';
	import { digitDp, EXAMPLE_BOUND, EXAMPLE_RULE, extractCode, MEMO_COLS, messages, stateName, type ChoiceStatus, type DigitDpState, type Rule } from './digit-dp';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			rule: 'Count numbers that…',
			adj: 'no equal adjacent digits',
			all: 'any number (template as is)',
			bound: 'Upper bound x (1 – 9999)',
			boundStrip: 'Upper bound x',
			prefixStrip: 'Prefix so far',
			tightLabel: 'tight',
			tryDigits: (s: DigitDpState) => `${stateName(s.pos, s.tight, s.started, s.prev)}: try dig = 0..${s.limit}`,
			start: 'solve(0, 1, 0, 0) is called first',
			memo: 'memo[pos][state]',
			memoNote: 'Columns: T = the tight state (prefix equals the bound), ∅ = only leading zeros so far, 0–9 = free (tight = 0) with prev_digit = that digit.',
			current: 'current state / digit',
			stack: 'on the call stack (waiting)',
			hit: 'memo hit (reused)',
			done: 'computed and stored',
			pruned: 'skipped: equals prev_digit',
			over: 'above limit',
			result: 'Answer',
		},
		vi: {
			rule: 'Đếm các số…',
			adj: 'không có 2 chữ số kề nhau bằng nhau',
			all: 'mọi số (đúng như template)',
			bound: 'Cận trên x (1 – 9999)',
			boundStrip: 'Cận trên x',
			prefixStrip: 'Tiền tố đã chọn',
			tightLabel: 'tight',
			tryDigits: (s: DigitDpState) => `${stateName(s.pos, s.tight, s.started, s.prev)}: thử dig = 0..${s.limit}`,
			start: 'Gọi solve(0, 1, 0, 0) đầu tiên',
			memo: 'memo[pos][trạng thái]',
			memoNote: 'Các cột: T = trạng thái tight (tiền tố bằng cận trên), ∅ = mới chỉ có số 0 đứng đầu, 0–9 = đã tự do (tight = 0) với prev_digit là chữ số đó.',
			current: 'trạng thái / chữ số đang xét',
			stack: 'đang chờ trên ngăn xếp đệ quy',
			hit: 'lấy lại từ memo',
			done: 'đã tính và lưu',
			pruned: 'bỏ qua: bằng prev_digit',
			over: 'vượt quá limit',
			result: 'Kết quả',
		},
	};
	const text = $derived(T[lang]);
	const HASH_KEY = '#digit-dp=';

	let rule = $state<Rule>(EXAMPLE_RULE);
	let bound = $state(EXAMPLE_BOUND);
	let boundText = $state(EXAMPLE_BOUND);
	let inputError = $state(false);
	let startIndex = $state(0);
	let currentIndex = 0;
	let copied = $state(false);

	const code = $derived(extractCode(template, rule));
	const steps = $derived(collect(digitDp(bound, rule, code)));

	const valid = (t: string) => /^[1-9]\d{0,3}$/.test(t);
	function apply() {
		const t = boundText.trim();
		if (!valid(t)) {
			inputError = true;
			return;
		}
		inputError = false;
		bound = t;
	}
	function randomize() {
		bound = String(100 + Math.floor(Math.random() * 900));
		boundText = bound;
		inputError = false;
	}
	function example() {
		bound = EXAMPLE_BOUND;
		boundText = bound;
		rule = EXAMPLE_RULE;
		inputError = false;
	}
	async function share() {
		const url = `${location.origin}${location.pathname}${HASH_KEY}${rule}.${bound}~${currentIndex}`;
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
		const [head, stepPart] = decodeURIComponent(location.hash.slice(HASH_KEY.length)).split('~');
		const [r, b] = (head ?? '').split('.');
		if (r === 'adj' || r === 'all') rule = r;
		if (b && valid(b)) {
			bound = b;
			boundText = b;
		}
		startIndex = Number(stepPart) || 0;
	});

	const colHeaders = ['T', '∅', ...Array.from({ length: 10 }, (_, d) => String(d))];

	function memoView(s: DigitDpState) {
		const rows = s.memo.map((row, r) => row.map((v, c) => (v !== null ? v : s.stack.includes(`${r},${c}`) ? '…' : '')));
		const marks: Record<string, Mark> = {};
		s.memo.forEach((row, r) =>
			row.forEach((v, c) => {
				if (v !== null) marks[`${r},${c}`] = 'done';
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

<Player {steps} {code} messages={messages[lang]} {labels} initialIndex={startIndex} onindex={(k) => (currentIndex = k)}>
	{#snippet controls()}
		<label class="cpv-field rule">
			<span>{text.rule}</span>
			<select bind:value={rule}>
				<option value="adj">{text.adj}</option>
				<option value="all">{text.all}</option>
			</select>
		</label>
		<label class="cpv-field narrow">
			<span>{text.bound}</span>
			<input
				type="text"
				inputmode="numeric"
				bind:value={boundText}
				aria-invalid={inputError}
				onkeydown={(e) => e.key === 'Enter' && apply()}
			/>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={apply}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={example}>{labels.example}</button>
			<button type="button" onclick={share} title={labels.share} aria-label={labels.share}>{copied ? labels.copied : '🔗'}</button>
		</div>
		{#if inputError}<p class="cpv-error">{labels.invalidInput}: 1 – 9999</p>{/if}
	{/snippet}

	{#snippet visual(s: DigitDpState)}
		{@const n = s.bound.length}
		{@const pre = prefixView(s)}
		{@const ch = choiceView(s)}
		{@const memo = memoView(s)}
		<div class="cpv-stack">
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
				<ArrayStrip title={text.tryDigits(s)} values={ch.values} marks={ch.marks} subs={ch.subs} indexBase={null} cellWidth={40} />
			{:else}
				<p class="hint">{text.start}</p>
			{/if}

			<div>
				<Matrix
					title={text.memo}
					rows={memo.rows}
					rowHeaders={Array.from({ length: n }, (_, r) => `pos ${r}`)}
					{colHeaders}
					marks={memo.marks}
					cellWidth={MEMO_COLS > 10 ? 38 : 40}
					cellHeight={30}
				/>
				<p class="note">{text.memoNote}</p>
			</div>
			<Legend {lang} items={legendItems} />
		</div>
	{/snippet}
</Player>

<style>
	.rule {
		min-width: 0;
		max-width: 100%;
	}
	.rule select {
		max-width: 100%;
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
	.hint,
	.note {
		margin: 0;
		font-size: var(--sl-text-xs);
		color: var(--sl-color-gray-3);
	}
	.note {
		margin-top: 0.35rem;
	}
</style>
