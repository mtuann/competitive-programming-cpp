<script lang="ts">
	/** Pollard-Rho visualizer (dp-table engine) running rho_attempt of templates/math/pollard-rho-factorize.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { EXAMPLE, RHO_CODE, messages, parseInput, rhoSteps } from './pollard-rho';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'n x₀ c (n odd composite, 9 to 100 000)',
			err: 'Enter an odd composite n from 9 to 100 000, then optionally x₀ (0 ≤ x₀ < n) and c (1 ≤ c < n), for example "3599 2 1".',
			note: 'Row xᵢ: one hare step y = xᵢ of the template. x is the tortoise, q the running product of |x − y| mod n, gcd is computed only at the end of a batch. The last column shows y modulo the smallest prime p of n: the algorithm never sees it; purple cells are the steps where y ≡ x (mod p).',
		},
		vi: {
			input: 'n x₀ c (n lẻ, hợp số, từ 9 đến 100 000)',
			err: 'Nhập một hợp số lẻ n từ 9 đến 100 000, sau đó (tùy chọn) x₀ (0 ≤ x₀ < n) và c (1 ≤ c < n), ví dụ "3599 2 1".',
			note: 'Hàng xᵢ: một bước của thỏ y = xᵢ trong template. x là rùa, q là tích dồn của |x − y| mod n, gcd chỉ được tính ở cuối mỗi lô. Cột cuối là y theo modulo ước nguyên tố nhỏ nhất p của n: thuật toán không hề thấy cột này; ô tím là các bước có y ≡ x (mod p).',
		},
	};
	const text = $derived(T[lang]);
	const example = `${EXAMPLE.n} ${EXAMPLE.x0} ${EXAMPLE.c}`;
	let raw = $state(example);
	let input = $state(EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(rhoSteps(input.n, input.x0, input.c), 400));

	function apply(s = raw) {
		const got = parseInput(s);
		error = got === null;
		if (got !== null) {
			input = got;
			raw = `${got.n} ${got.x0} ${got.c}`;
		}
	}
	function randomize() {
		const picks = [1517, 2021, 3599, 5893, 7387, 8051, 10403, 2773, 9301, 91, 221, 25, 49, 1001];
		const n = picks[Math.floor(Math.random() * picks.length)];
		apply(`${n} ${Math.floor(Math.random() * n)} ${1 + Math.floor(Math.random() * (n - 1))}`);
	}
</script>

<DpTable {steps} code={RHO_CODE} {messages} {lang} hashKey="rho" hashInput={`${input.n} ${input.x0} ${input.c}`} onhashinput={(s) => parseInput(s) !== null && apply(s)} note={text.note} cellWidth={64}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(example)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
