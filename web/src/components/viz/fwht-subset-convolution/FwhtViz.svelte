<script lang="ts">
	/** Visualizer of the FWHT page: xor_convolution(a, b) of templates/dp/fwht-xor-convolution.cpp, butterfly by butterfly. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { FWHT_CODE, FWHT_EXAMPLE, messages, xorConvolutionSteps } from './fwht';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'a; b — 2, 4 or 8 whole numbers each, between −9 and 9',
			err: 'Give two lists of the same length 2, 4 or 8 (whole numbers between −9 and 9), separated by a semicolon, for example 1 2 3 4; 4 3 2 1.',
			note: 'Columns are masks in binary (bit 0 on the right). Rows â, b̂ and H(â·b̂) are transformed in place; the amber pair is the butterfly being computed. Values are exact integers: the template stores the same numbers modulo 998244353.',
		},
		vi: {
			hint: 'a; b — mỗi dãy 2, 4 hoặc 8 số nguyên trong khoảng −9 đến 9',
			err: 'Bạn cần nhập hai dãy cùng độ dài 2, 4 hoặc 8 (số nguyên từ −9 đến 9), ngăn cách bởi dấu chấm phẩy, ví dụ 1 2 3 4; 4 3 2 1.',
			note: 'Mỗi cột là một mặt nạ viết ở hệ nhị phân (bit 0 ở bên phải). Các hàng â, b̂ và H(â·b̂) được biến đổi tại chỗ; cặp ô màu hổ phách là phép bướm đang tính. Giá trị là số nguyên chính xác: template lưu đúng các số này theo modulo 998244353.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${FWHT_EXAMPLE.a.join(' ')}; ${FWHT_EXAMPLE.b.join(' ')}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): { a: number[]; b: number[] } | null {
		const parts = s.split(';');
		if (parts.length !== 2) return null;
		const [a, b] = parts.map((p) => p.trim().split(/[\s,]+/).filter(Boolean).map(Number));
		const ok = (v: number[]) => [2, 4, 8].includes(v.length) && v.every((x) => Number.isInteger(x) && x >= -9 && x <= 9);
		if (!ok(a) || !ok(b) || a.length !== b.length) return null;
		return { a, b };
	}
	const steps = $derived.by(() => {
		const p = parse(input) ?? FWHT_EXAMPLE;
		return collect(xorConvolutionSteps(p.a, p.b));
	});

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = [2, 4, 8][r(3)];
		const arr = () => Array.from({ length: n }, () => r(7) - 2);
		apply(`${arr().join(' ')}; ${arr().join(' ')}`);
	}
</script>

<DpTable {steps} code={FWHT_CODE} {messages} {lang} hashKey="fwht" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
