<script lang="ts">
	/** Lucy_Hedgehog prime counting visualizer (dp-table engine) running PrimeCount of templates/math/lucy-prime-count.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { EXAMPLE_N, LUCY_CODE, N_MAX, lucySteps, messages, parseN } from './lucy';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: `n, 2 ≤ n ≤ ${N_MAX}`,
			err: `Enter an integer n from 2 to ${N_MAX}.`,
			note: 'One column per v in Q_n, one row per round (the value of g after that round). The template keeps one array and updates it from the largest v down; the rows show that each update only reads values of the previous round. Gray cells do not change in this round (v < p²).',
			legend: { active: 'g(v) being updated', visited: 'values read (previous round)', muted: 'unchanged this round', done: 'π(n)' },
		},
		vi: {
			input: `n, 2 ≤ n ≤ ${N_MAX}`,
			err: `Nhập số nguyên n từ 2 đến ${N_MAX}.`,
			note: 'Mỗi cột là một v thuộc Q_n, mỗi hàng là một vòng (giá trị của g sau vòng đó). Template chỉ giữ một mảng và cập nhật từ v lớn nhất xuống; các hàng cho thấy mỗi lần cập nhật chỉ đọc giá trị của vòng trước. Ô xám không đổi trong vòng này (v < p²).',
			legend: { active: 'g(v) đang cập nhật', visited: 'giá trị được đọc (vòng trước)', muted: 'không đổi ở vòng này', done: 'π(n)' },
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(String(EXAMPLE_N));
	let n = $state(EXAMPLE_N);
	let error = $state(false);
	const steps = $derived(collect(lucySteps(n), 400));

	function apply(s = raw) {
		const got = parseN(s);
		error = got === null;
		if (got !== null) {
			n = got;
			raw = String(got);
		}
	}
	function randomize() {
		apply(String(2 + Math.floor(Math.random() * (N_MAX - 1))));
	}
</script>

<DpTable
	{steps}
	code={LUCY_CODE}
	{messages}
	{lang}
	hashKey="lucy"
	hashInput={String(n)}
	onhashinput={(s) => parseN(s) !== null && apply(s)}
	note={text.note}
	legend={[
		{ mark: 'active', label: text.legend.active },
		{ mark: 'visited', label: text.legend.visited },
		{ mark: 'muted', label: text.legend.muted },
		{ mark: 'done', label: text.legend.done },
	]}
	cellWidth={40}
>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(String(EXAMPLE_N))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
