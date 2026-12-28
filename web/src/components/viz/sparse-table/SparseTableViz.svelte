<script lang="ts">
	/** Sparse table build + queries on the dp-table engine, with array / query input, Random, Example and share link. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { formatInput, parseInput, sparseTable, ST_CODE, ST_EXAMPLE, stLegend, stMessages } from './sparse-table';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { a: 'Array a (1–10 integers in -99..99)', q: 'Queries l r, 1-based inclusive (up to 4, separated by ;)', err: 'Enter 1–10 integers, and up to 4 queries "l r" with 1 ≤ l ≤ r ≤ n.', note: 'Rows: k (block length 2^k); columns: start index i, 1-based like a[1..n]. Gray cells do not exist: the block would end past n.' },
		vi: { a: 'Mảng a (1–10 số nguyên trong -99..99)', q: 'Truy vấn l r, đánh số từ 1, đoạn đóng (tối đa 4, cách nhau bởi ;)', err: 'Nhập 1–10 số nguyên, và tối đa 4 truy vấn "l r" với 1 ≤ l ≤ r ≤ n.', note: 'Hàng: k (khối độ dài 2^k); cột: chỉ số bắt đầu i, đánh số từ 1 như a[1..n]. Ô xám không tồn tại: khối sẽ vượt quá n.' },
	};
	const text = $derived(T[lang]);
	const EX = formatInput(ST_EXAMPLE);
	let rawA = $state(EX.a);
	let rawQ = $state(EX.q);
	let input = $state(ST_EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(sparseTable(input, lang)));
	const hashInput = $derived(`${formatInput(input).a}|${formatInput(input).q}`);

	function apply(a = rawA, q = rawQ) {
		const got = parseInput(a, q);
		error = got === null;
		if (got) {
			input = got;
			rawA = a;
			rawQ = q;
		}
	}
	function restore(s: string) {
		const [a, q = ''] = s.split('|');
		if (parseInput(a ?? '', q)) apply(a, q);
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 5 + r(5);
		const a = Array.from({ length: n }, () => 1 + r(9));
		const qs = Array.from({ length: 2 }, () => {
			const l = 1 + r(n);
			return `${l} ${l + r(n - l + 1)}`;
		});
		apply(a.join(' '), qs.join('; '));
	}
</script>

<DpTable {steps} code={ST_CODE} messages={stMessages} {lang} hashKey="sparse" {hashInput} onhashinput={restore} note={text.note} legend={stLegend(lang)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.a}</span>
			<input type="text" bind:value={rawA} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.q}</span>
			<input type="text" bind:value={rawQ} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EX.a, EX.q)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
