<script lang="ts">
	/** guess_degree() of templates/foundations/difference-table.cpp on the dp-table engine, with your own sequence. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, guessSteps, messages } from './differences';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: '3 to 8 integers f(1), f(2), …, each at most 100000 in absolute value',
			err: 'Enter 3 to 8 integers, each between −100000 and 100000.',
			note: 'Columns: n. Row 0 is f(n); row d + 1 holds the differences of row d. The search stops at the first constant row that still has 3 entries.',
			legend: { active: 'difference being computed', visited: 'the two entries it subtracts', done: 'constant row: the guessed degree', bad: 'an entry that breaks "constant"', range: 'row being checked' },
		},
		vi: {
			hint: '3 đến 8 số nguyên f(1), f(2), …, trị tuyệt đối không quá 100000',
			err: 'Hãy nhập 3 đến 8 số nguyên, mỗi số trong khoảng −100000 đến 100000.',
			note: 'Cột: n. Hàng 0 là f(n); hàng d + 1 chứa hiệu của hàng d. Việc tìm dừng ở hàng hằng đầu tiên còn ít nhất 3 phần tử.',
			legend: { active: 'hiệu đang tính', visited: 'hai phần tử được trừ', done: 'hàng hằng: bậc phỏng đoán', bad: 'phần tử phá vỡ tính hằng', range: 'hàng đang kiểm tra' },
		},
	};
	const text = $derived(T[lang]);
	const EX = EXAMPLE.join(' ');

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): number[] | null {
		const parts = s.trim().split(/[\s,]+/).filter(Boolean);
		if (parts.length < 3 || parts.length > 8) return null;
		const v = parts.map(Number);
		if (v.some((x) => !Number.isInteger(x) || Math.abs(x) > 100000)) return null;
		return v;
	}
	const steps = $derived(collect(guessSteps(parse(input) ?? EXAMPLE)));
	const legend = $derived(
		(['active', 'visited', 'done', 'bad', 'range'] as const).map((mark) => ({ mark, label: text.legend[mark] })),
	);

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const a = r(5) - 2;
		const b = r(7) - 3;
		const c = r(9) - 4;
		const d = r(3);
		apply(Array.from({ length: 7 }, (_, i) => d * (i + 1) ** 3 + a * (i + 1) ** 2 + b * (i + 1) + c).join(' '));
	}
</script>

<DpTable
	{steps}
	code={CODE}
	{messages}
	{lang}
	hashKey="difference-table"
	hashInput={input}
	onhashinput={(s) => apply(s)}
	note={text.note}
	{legend}
>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EX)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
