<script lang="ts">
	/** Visualizer of the Counting Basics page: the factorial / inverse-factorial tables of Comb, then one binom query. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { COMB_CODE, EXAMPLE, combSteps, isPrime, messages, type CombInput } from './comb';
	import { legendOf } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: '"max_n p n k" with 1 ≤ max_n ≤ 8, p a prime ≤ 97, then the query C(n, k)',
			err: 'Give four whole numbers "max_n p n k": 1 ≤ max_n ≤ 8, p a prime from 2 to 97, 0 ≤ n, k ≤ 9.',
			note: 'Row fact holds i! mod p, row inv_fact holds the inverse of i! mod p; column i is the value i. A small prime keeps every number readable; the code is the same with p = 10^9 + 7. Try max_n ≥ p to see the table break.',
		},
		vi: {
			hint: '"max_n p n k" với 1 ≤ max_n ≤ 8, p là số nguyên tố ≤ 97, rồi truy vấn C(n, k)',
			err: 'Bạn cần nhập bốn số nguyên "max_n p n k": 1 ≤ max_n ≤ 8, p là số nguyên tố từ 2 đến 97, 0 ≤ n, k ≤ 9.',
			note: 'Hàng fact chứa i! mod p, hàng inv_fact chứa nghịch đảo của i! mod p; cột i ứng với giá trị i. Số nguyên tố nhỏ giúp mọi số dễ đọc; code giữ nguyên với p = 10^9 + 7. Hãy thử max_n ≥ p để thấy bảng hỏng.',
		},
	};
	const text = $derived(T[lang]);
	const show = (c: CombInput) => `${c.maxN} ${c.mod} ${c.n} ${c.k}`;
	const EX = show(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): CombInput | null {
		const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		if (v.length !== 4 || v.some((x) => !Number.isInteger(x))) return null;
		const [maxN, mod, n, k] = v;
		if (maxN < 1 || maxN > 8 || !isPrime(mod) || mod > 97 || n < 0 || n > 9 || k < 0 || k > 9) return null;
		return { maxN, mod, n, k };
	}
	const steps = $derived(collect(combSteps(parse(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const primes = [7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
		const maxN = 4 + r(5);
		const n = 1 + r(maxN);
		apply(`${maxN} ${primes[r(primes.length)]} ${n} ${r(n + 1)}`);
	}
</script>

<DpTable {steps} legend={legendOf(steps, lang)} code={COMB_CODE} {messages} {lang} hashKey="comb" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
