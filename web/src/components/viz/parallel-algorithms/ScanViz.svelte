<script lang="ts">
	/** Visualizer of the Parallel Algorithms page: blelloch_exclusive_scan of templates/advanced/blelloch-exclusive-scan.cpp, one parallel round per step. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { SCAN_CODE, SCAN_EXAMPLE, blellochSteps, messages } from './scan';
	import { scanLegend } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: '1 to 8 whole numbers between −99 and 99',
			err: 'Give 1 to 8 whole numbers between −99 and 99, separated by spaces, for example 3 1 7 0 4 1 6 3.',
			note: 'Row = the array t after one parallel round; columns = indices. Amber cells are written in this round, blue cells are what it reads, gray cells are padding (0, the identity).',
		},
		vi: {
			hint: '1 đến 8 số nguyên trong khoảng −99 đến 99',
			err: 'Bạn cần nhập 1 đến 8 số nguyên trong khoảng −99 đến 99, cách nhau bởi dấu cách, ví dụ 3 1 7 0 4 1 6 3.',
			note: 'Mỗi hàng là mảng t sau một vòng song song; mỗi cột là một chỉ số. Ô màu hổ phách được ghi trong vòng này, ô màu xanh là ô được đọc, ô xám là phần bù (0, phần tử đơn vị).',
		},
	};
	const text = $derived(T[lang]);
	const EX = SCAN_EXAMPLE.join(' ');

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): number[] | null {
		const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		if (v.length < 1 || v.length > 8 || !v.every((x) => Number.isInteger(x) && x >= -99 && x <= 99)) return null;
		return v;
	}
	const steps = $derived(collect(blellochSteps(parse(input) ?? SCAN_EXAMPLE, lang)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 1 + r(8);
		apply(Array.from({ length: n }, () => r(10)).join(' '));
	}
</script>

<DpTable {steps} code={SCAN_CODE} {messages} {lang} hashKey="scan" hashInput={input} onhashinput={(s) => apply(s)} note={text.note} legend={scanLegend(lang, true, true)}>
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
