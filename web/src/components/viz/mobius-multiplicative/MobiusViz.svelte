<script lang="ts">
	/** Coprime pairs by Möbius (dp-table engine) running LinearSieve (mu), count_divisible_multiples and count_coprime_pairs of templates/math/mobius-linear-sieve.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, legend, MAX_COUNT, MAX_VALUE, messages, mobiusSteps, parseValues } from './mobius';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			a: `Numbers (1 to ${MAX_COUNT}, each 1..${MAX_VALUE})`,
			err: `Enter 1 to ${MAX_COUNT} whole numbers from 1 to ${MAX_VALUE}.`,
			note: 'Column d holds every array of the template at index d: freq[d] (how often d occurs), μ(d) from the linear sieve, cnt[d] (how many numbers d divides), C(cnt[d], 2) (pairs whose gcd is a multiple of d) and the term μ(d) · C added to the answer.',
		},
		vi: {
			a: `Các số (1 đến ${MAX_COUNT} số, mỗi số 1..${MAX_VALUE})`,
			err: `Nhập từ 1 đến ${MAX_COUNT} số nguyên từ 1 đến ${MAX_VALUE}.`,
			note: 'Cột d chứa mọi mảng của template tại chỉ số d: freq[d] (d xuất hiện bao nhiêu lần), μ(d) từ sàng tuyến tính, cnt[d] (bao nhiêu số chia hết cho d), C(cnt[d], 2) (số cặp có gcd là bội của d) và số hạng μ(d) · C được cộng vào đáp án.',
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(EXAMPLE.join(' '));
	let input = $state<number[]>([...EXAMPLE]);
	let error = $state(false);
	const steps = $derived(collect(mobiusSteps(input)));
	const hashInput = $derived(input.join(','));

	function apply(s = raw) {
		const got = parseValues(s);
		error = got === null;
		if (got) {
			input = got;
			raw = got.join(' ');
		}
	}
	function restore(s: string) {
		if (parseValues(s.replace(/,/g, ' '))) apply(s.replace(/,/g, ' '));
	}
	function randomize() {
		const n = 4 + Math.floor(Math.random() * (MAX_COUNT - 3));
		const out: number[] = [];
		for (let i = 0; i < n; i++) out.push(1 + Math.floor(Math.random() * 16));
		apply(out.join(' '));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="mobius" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)} cellWidth={40}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.a}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE.join(' '))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
