<script lang="ts">
	/** Quotient-block visualizer (dp-table engine) running divisor_sum_prefix of templates/math/dirichlet-convolution-sigma-sum.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { EXAMPLE_N, N_MAX, N_MIN, SIGMA_CODE, messages, parseInput, sigmaSteps } from './dirichlet';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: `n (${N_MIN} to ${N_MAX})`,
			err: `Enter one integer n from ${N_MIN} to ${N_MAX}, for example "${EXAMPLE_N}".`,
			note: 'One row per block [l, r] of equal ⌊n/d⌋: q is the common quotient, Σd the sum of the divisors in the block, q·Σd what the block adds, and the last column the running answer. The loop jumps from r straight to r + 1, so the number of rows is the number of distinct quotients.',
		},
		vi: {
			input: `n (từ ${N_MIN} đến ${N_MAX})`,
			err: `Nhập một số nguyên n từ ${N_MIN} đến ${N_MAX}, ví dụ "${EXAMPLE_N}".`,
			note: 'Mỗi hàng là một khối [l, r] có cùng ⌊n/d⌋: q là thương chung, Σd là tổng các ước trong khối, q·Σd là phần khối đóng góp, cột cuối là đáp số đang cộng dồn. Vòng lặp nhảy thẳng từ r sang r + 1, nên số hàng chính là số thương phân biệt.',
		},
	};
	const text = $derived(T[lang]);
	const example = String(EXAMPLE_N);
	let raw = $state(example);
	let input = $state(EXAMPLE_N);
	let error = $state(false);
	const steps = $derived(collect(sigmaSteps(input), 400));

	function apply(s = raw) {
		const got = parseInput(s);
		error = got === null;
		if (got !== null) {
			input = got;
			raw = String(got);
		}
	}
	function randomize() {
		apply(String(1 + Math.floor(Math.random() * 200)));
	}
</script>

<DpTable {steps} code={SIGMA_CODE} {messages} {lang} hashKey="dirichlet" hashInput={String(input)} onhashinput={(s) => parseInput(s) !== null && apply(s)} note={text.note} cellWidth={64}>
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
