<script lang="ts">
	/** Knuth optimization visualizer (dp-table engine) running knuth_interval_dp of templates/dp/knuth-optimization.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, knuthSteps, legend, messages, parseArray } from './knuth';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			a: 'Array a[1..n] (2–6 numbers, 1..99); cost(l, r) = sum',
			err: 'Enter 2 to 6 whole numbers from 1 to 99.',
			note: 'Cell (l, r) = dp[l][r] (opt[l][r]). Purple arrows: the two opt values that bound the window. Then each step tries one split k inside it: dp[l][k] in the same row, dp[k+1][r] in the same column.',
		},
		vi: {
			a: 'Mảng a[1..n] (2–6 số, 1..99); cost(l, r) = tổng',
			err: 'Nhập từ 2 đến 6 số nguyên từ 1 đến 99.',
			note: 'Ô (l, r) = dp[l][r] (opt[l][r]). Mũi tên tím: hai giá trị opt chặn hai đầu cửa sổ. Sau đó mỗi bước thử một điểm chia k trong cửa sổ: dp[l][k] cùng hàng, dp[k+1][r] cùng cột.',
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(EXAMPLE.join(' '));
	let input = $state<number[]>([...EXAMPLE]);
	let error = $state(false);
	const steps = $derived(collect(knuthSteps(input)));
	const hashInput = $derived(input.join(','));

	function apply(s = raw) {
		const got = parseArray(s);
		error = got === null;
		if (got) {
			input = got;
			raw = got.join(' ');
		}
	}
	function restore(s: string) {
		if (parseArray(s.replace(/,/g, ' '))) apply(s.replace(/,/g, ' '));
	}
	function randomize() {
		const n = 4 + Math.floor(Math.random() * 3); // 4..6
		apply(Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 9)).join(' '));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="knuth" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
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
