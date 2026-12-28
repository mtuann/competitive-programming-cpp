<script lang="ts">
	/** The O(n^2) LIS recurrence on the dp-table engine, with array input, Random, Example and a share link. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { parseIntList } from '../kit/stepper/demo';
	import { QUAD_CODE, quadLegend, quadMessages, quadraticSteps } from './quadratic';
	import { LIS_EXAMPLE } from './tails';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { a: 'Array a (1–8 integers in -99..99)', err: 'Enter 1 to 8 whole numbers in -99..99.', note: 'Row a holds the input, row dp the answer for "a subsequence that ends exactly here".' },
		vi: { a: 'Mảng a (1–8 số nguyên trong -99..99)', err: 'Bạn nhập từ 1 đến 8 số nguyên trong -99..99.', note: 'Hàng a là dữ liệu vào, hàng dp là đáp án cho "dãy con kết thúc đúng tại đây".' },
	};
	const text = $derived(T[lang]);
	const EX = LIS_EXAMPLE.join(' ');
	let raw = $state(EX);
	let input = $state([...LIS_EXAMPLE]);
	let error = $state(false);
	const steps = $derived(collect(quadraticSteps(input, lang)));

	function apply(s = raw) {
		const got = parseIntList(s, { min: -99, max: 99, maxCount: 8 });
		error = !got.ok;
		if (got.ok) {
			input = got.value;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		apply(Array.from({ length: 6 + r(3) }, () => 1 + r(9)).join(' '));
	}
</script>

<DpTable {steps} code={QUAD_CODE} messages={quadMessages} {lang} hashKey="lis-dp" hashInput={input.join(' ')} onhashinput={(s) => apply(s)} note={text.note} legend={quadLegend[lang]}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.a}</span>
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
