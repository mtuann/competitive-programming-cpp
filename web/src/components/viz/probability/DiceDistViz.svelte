<script lang="ts">
	/** Distribution DP of a fair k-sided die thrown n times (dp-table engine), running templates/math/probability-distribution-dp.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, diceDist, EXAMPLE, legend, messages, parseDice } from './dice';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'faces k, throws n, range a b (e.g. 4 2 5 6)',
			err: 'Enter four integers: k in 2..6, n in 1..3 with n · k ≤ 12, and 0 ≤ a ≤ b ≤ n · k.',
			note: 'Row i = the distribution after i throws, column s = the sum. Each value is a probability with denominator k^i. Amber: the cell cur[s] being pushed; purple: the cells of the next row it adds to; faded: sums the row cannot reach.',
		},
		vi: {
			input: 'số mặt k, số lần gieo n, đoạn a b (ví dụ 4 2 5 6)',
			err: 'Nhập bốn số nguyên: k trong 2..6, n trong 1..3 với n · k ≤ 12, và 0 ≤ a ≤ b ≤ n · k.',
			note: 'Hàng i = phân phối sau i lần gieo, cột s = tổng. Mỗi giá trị là một xác suất có mẫu k^i. Màu hổ phách: ô cur[s] đang được đẩy đi; màu tím: các ô của hàng sau nhận thêm; mờ: các tổng hàng đó không thể đạt.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.k} ${EXAMPLE.n} ${EXAMPLE.a} ${EXAMPLE.b}`;
	let raw = $state(EX);
	let input = $state({ ...EXAMPLE });
	let error = $state(false);
	const steps = $derived(collect(diceDist(input.k, input.n, input.a, input.b, lang)));
	const hashInput = $derived(`${input.k},${input.n},${input.a},${input.b}`);

	function apply(s = raw) {
		const got = parseDice(s);
		error = got === null;
		if (got) {
			input = got;
			raw = `${got.k} ${got.n} ${got.a} ${got.b}`;
		}
	}
	function restore(s: string) {
		if (parseDice(s.replace(/,/g, ' '))) apply(s.replace(/,/g, ' '));
	}
	function randomize() {
		const r = (m: number) => Math.floor(Math.random() * m);
		const k = 2 + r(5);
		const n = 1 + r(Math.min(3, Math.floor(12 / k)));
		const a = n + r(n * k - n + 1);
		const b = a + r(n * k - a + 1);
		apply(`${k} ${n} ${a} ${b}`);
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="dice-dist" {hashInput} onhashinput={restore} note={text.note} legend={legend[lang]}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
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
