<script lang="ts">
	/** Visualizer of the Berlekamp-Massey / Kitamasa page: berlekamp_massey, one table row per term. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { BM_CODE, BM_EXAMPLE, bmSteps, messages } from './bm';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: '1 to 10 whole numbers between −99 and 99',
			err: 'Give 1 to 10 whole numbers between −99 and 99, separated by spaces or commas.',
			note: 'One row per term a(i): the discrepancy d, the length L after the step and the recurrence c1..cL after the step. Arithmetic is modulo 998244353; numbers above half the modulus are shown as negative.',
		},
		vi: {
			hint: '1 đến 10 số nguyên trong khoảng −99 đến 99',
			err: 'Bạn cần nhập 1 đến 10 số nguyên trong khoảng −99 đến 99, cách nhau bởi dấu cách hoặc dấu phẩy.',
			note: 'Mỗi hàng là một số hạng a(i): độ lệch d, độ dài L sau bước đó và hệ thức c1..cL sau bước đó. Phép tính lấy modulo 998244353; số lớn hơn nửa modulo được hiển thị là số âm.',
		},
	};
	const text = $derived(T[lang]);
	const EX = BM_EXAMPLE.join(' ');

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): number[] | null {
		const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		if (v.length < 1 || v.length > 10 || v.some((x) => !Number.isInteger(x) || x < -99 || x > 99)) return null;
		return v;
	}
	const steps = $derived(collect(bmSteps(parse(input) ?? BM_EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		// a random recurrence of order 1-3 with small coefficients, 8 terms
		const L = 1 + r(3);
		const c = Array.from({ length: L }, () => r(3) - 1);
		const a = Array.from({ length: L }, () => r(4));
		while (a.length < 8) {
			const v = c.reduce((s, x, j) => s + x * a[a.length - 1 - j], 0);
			if (Math.abs(v) > 99) break;
			a.push(v);
		}
		apply(a.join(' '));
	}
</script>

<DpTable {steps} code={BM_CODE} {messages} {lang} hashKey="bm" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
