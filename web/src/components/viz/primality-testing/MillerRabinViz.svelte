<script lang="ts">
	/** Miller-Rabin visualizer (dp-table engine) running is_composite_witness + is_prime of templates/math/miller-rabin.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, messages, mrSteps, parseInput } from './miller-rabin';
	import { stepLegend } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'n (1 to 10 000 000)',
			err: 'Enter an integer from 1 to 10 000 000 whose n − 1 has at most 5 factors 2 (for example 252601, 561, 2047, 97).',
			note: 'Row: one base a of the template, in order. Column k: x = a^(2^k · d) mod n, each cell the square of the one to its left. A base passes when its row starts at 1 or reaches n − 1 (green); a row that ends without n − 1 is a witness (red).',
		},
		vi: {
			input: 'n (từ 1 đến 10 000 000)',
			err: 'Nhập một số nguyên từ 1 đến 10 000 000 sao cho n − 1 có không quá 5 thừa số 2 (ví dụ 252601, 561, 2047, 97).',
			note: 'Hàng: một cơ sở a của template, theo thứ tự. Cột k: x = a^(2^k · d) mod n, mỗi ô là bình phương của ô bên trái. Một cơ sở qua khi hàng của nó bắt đầu bằng 1 hoặc gặp n − 1 (xanh lá); hàng kết thúc mà không gặp n − 1 là nhân chứng (đỏ).',
		},
	};
	const text = $derived(T[lang]);
	const example = String(EXAMPLE);
	let raw = $state(example);
	let n = $state(EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(mrSteps(n, lang), 200));

	function apply(s = raw) {
		const got = parseInput(s);
		error = got === null;
		if (got !== null) {
			n = got;
			raw = String(got);
		}
	}
	function randomize() {
		const picks = [561, 1105, 1729, 2047, 2821, 6601, 8911, 15841, 29341, 41041, 97, 101, 7919, 104729, 1373653, 9973, 1000003];
		for (;;) {
			const v = Math.random() < 0.5 ? picks[Math.floor(Math.random() * picks.length)] : 3 + 2 * Math.floor(Math.random() * 500000);
			if (parseInput(String(v)) !== null) return apply(String(v));
		}
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="miller-rabin" hashInput={String(n)} onhashinput={(s) => parseInput(s) !== null && apply(s)} note={text.note} legend={stepLegend(lang)} cellWidth={76}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.input}</span>
			<input type="text" inputmode="numeric" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(example)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
