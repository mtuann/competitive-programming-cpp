<script lang="ts">
	/** Visualizer of the Lucas Theorem page: LucasCombPrime::binom, one base-p digit per step. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { EXAMPLE, LUCAS_CODE, MAX_N, isPrime, lucasSteps, messages } from './lucas';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'n k p, with 0 ≤ n ≤ 10^12 and p a prime ≤ 97',
			err: 'Give three integers n k p with 0 ≤ n ≤ 10^12 and p a prime between 2 and 97.',
			note: 'Each column is one base-p digit, lowest first (the order of the loop). Row C(n_i,k_i) holds the digit binomial; row "result" the product so far. A digit of k larger than the digit of n makes the answer 0.',
		},
		vi: {
			hint: 'n k p, với 0 ≤ n ≤ 10^12 và p nguyên tố ≤ 97',
			err: 'Bạn cần nhập ba số nguyên n k p với 0 ≤ n ≤ 10^12 và p là số nguyên tố từ 2 tới 97.',
			note: 'Mỗi cột là một chữ số trong hệ cơ số p, chữ số thấp nhất trước (thứ tự của vòng lặp). Hàng C(n_i,k_i) chứa tổ hợp của chữ số; hàng "result" là tích tới lúc đó. Một chữ số của k lớn hơn chữ số của n làm đáp án bằng 0.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.n} ${EXAMPLE.k} ${EXAMPLE.p}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): [number, number, number] | null {
		const v = s.trim().split(/[\s,]+/).map(Number);
		if (v.length !== 3 || !v.every(Number.isSafeInteger)) return null;
		const [n, k, p] = v;
		return n >= 0 && n <= MAX_N && k >= 0 && p >= 2 && p <= 97 && isPrime(p) ? [n, k, p] : null;
	}
	const steps = $derived(collect(lucasSteps(...(parse(input) ?? [EXAMPLE.n, EXAMPLE.k, EXAMPLE.p]))));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s.trim();
			raw = s.trim();
		}
	}
	function randomize() {
		const ps = [2, 3, 5, 7, 11, 13];
		const p = ps[Math.floor(Math.random() * ps.length)];
		const n = Math.floor(Math.random() * 5000);
		apply(`${n} ${Math.floor(Math.random() * (n + 1))} ${p}`);
	}
</script>

<DpTable {steps} code={LUCAS_CODE} {messages} {lang} hashKey="lucas" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
