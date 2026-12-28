<script lang="ts">
	/** Interval DP visualizer (dp-table engine) running merge_cost of templates/dp/interval-dp.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, legend, mergeSteps, messages, parseArray } from './interval-dp';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			a: 'Piles a[1..n] (2–7 numbers, 1..99)',
			err: 'Enter 2 to 7 whole numbers from 1 to 99.',
			note: 'Row l, column r holds dp[l][r]. Each step tries one split k: the cell left of the active one in its row (dp[l][k]) and the cell below it in its column (dp[k+1][r]).',
		},
		vi: {
			a: 'Các đống a[1..n] (2–7 số, 1..99)',
			err: 'Nhập từ 2 đến 7 số nguyên từ 1 đến 99.',
			note: 'Hàng l, cột r chứa dp[l][r]. Mỗi bước thử một điểm chia k: ô bên trái ô đang tính trong cùng hàng (dp[l][k]) và ô bên dưới nó trong cùng cột (dp[k+1][r]).',
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(EXAMPLE.join(' '));
	let input = $state<number[]>([...EXAMPLE]);
	let error = $state(false);
	const steps = $derived(collect(mergeSteps(input)));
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
		const n = 3 + Math.floor(Math.random() * 3);
		apply(Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 9)).join(' '));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="interval-dp" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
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
