<script lang="ts">
	/** Visualizer of the Primitive Root page: primitive_root_prime testing g = 2, 3, ... against the prime divisors of p - 1. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { EXAMPLE, PR_CODE, isPrime, messages, prSteps } from './primitive-root';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'a prime p with 2 ≤ p ≤ 2000',
			err: 'Give one prime number p with 2 ≤ p ≤ 2000.',
			note: 'Row "g = …" is one candidate. Column g^e holds g^e mod p for e = (p − 1)/q, one column per prime q dividing p − 1. A 1 rejects the candidate; the first row without a 1 is the answer.',
		},
		vi: {
			hint: 'một số nguyên tố p với 2 ≤ p ≤ 2000',
			err: 'Bạn cần nhập một số nguyên tố p với 2 ≤ p ≤ 2000.',
			note: 'Hàng "g = …" là một ứng viên. Cột g^e chứa g^e mod p với e = (p − 1)/q, mỗi ước nguyên tố q của p − 1 một cột. Một số 1 loại ứng viên; hàng đầu tiên không có số 1 là đáp án.',
		},
	};
	const text = $derived(T[lang]);
	const EX = String(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): number | null {
		const v = Number(s.trim());
		return Number.isInteger(v) && v >= 2 && v <= 2000 && isPrime(v) ? v : null;
	}
	const steps = $derived(collect(prSteps(parse(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s.trim();
			raw = s.trim();
		}
	}
	function randomize() {
		const ps: number[] = [];
		for (let n = 3; n <= 400; n++) if (isPrime(n)) ps.push(n);
		apply(String(ps[Math.floor(Math.random() * ps.length)]));
	}
</script>

<DpTable {steps} code={PR_CODE} {messages} {lang} hashKey="proot" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
