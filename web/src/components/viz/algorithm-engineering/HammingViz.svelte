<script lang="ts">
	/** Visualizer of the Algorithm Engineering page: min_pair_hamming, one xor + popcount per pair, with the early stop at 0. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, LIMITS, hammingSteps, messages, parseInput } from './hamming';
	import { legendOf } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: `2 to ${LIMITS.nMax} bit strings of one length ≤ ${LIMITS.kMax}`,
			err: `Give 2 to ${LIMITS.nMax} strings of 0 and 1, all of the same length from 1 to ${LIMITS.kMax}, separated by spaces.`,
			note: 'Row i, column j > i is the distance of strings i and j. The code compares packed words: x ^ masks[j] has a 1 where the strings differ, and popcount counts them. Try two equal strings to see the early stop.',
		},
		vi: {
			hint: `2 đến ${LIMITS.nMax} xâu bit cùng độ dài ≤ ${LIMITS.kMax}`,
			err: `Bạn cần nhập 2 đến ${LIMITS.nMax} xâu gồm 0 và 1, cùng độ dài từ 1 đến ${LIMITS.kMax}, cách nhau bởi dấu cách.`,
			note: 'Hàng i, cột j > i là khoảng cách giữa xâu i và xâu j. Code so sánh các word đã nén: x ^ masks[j] có bit 1 ở chỗ hai xâu khác nhau, và popcount đếm chúng. Hãy thử hai xâu bằng nhau để thấy vòng lặp dừng sớm.',
		},
	};
	const text = $derived(T[lang]);
	const EX = EXAMPLE.join(' ');

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);
	const steps = $derived(collect(hammingSteps(parseInput(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parseInput(s) === null;
		if (!error) {
			input = s.trim();
			raw = s.trim();
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 3 + r(LIMITS.nMax - 2);
		const k = 3 + r(LIMITS.kMax - 2);
		const v = Array.from({ length: n }, () => Array.from({ length: k }, () => (r(2) ? '1' : '0')).join(''));
		apply(v.join(' '));
	}
</script>

<DpTable {steps} legend={legendOf(steps.map((s) => s.state), lang)} code={CODE} {messages} {lang} hashKey="hamming" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
