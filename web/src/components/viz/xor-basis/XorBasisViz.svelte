<script lang="ts">
	/** XOR basis (bits engine) running XorBasis::insert and XorBasis::max_xor of templates/math/xor-basis.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import Bits from '../engines/bits/Bits.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, legend, MAX_COUNT, MAX_VALUE, messages, parseValues, xorBasisSteps } from './xorbasis';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			a: `Numbers (1 to ${MAX_COUNT}, each 0..${MAX_VALUE})`,
			err: `Enter 1 to ${MAX_COUNT} whole numbers from 0 to ${MAX_VALUE}.`,
			note: 'Rows basis[b] are the stored vectors; vector basis[b] has its highest set bit at b (amber). The strip below is the input: green = independent (stored), gray = dependent (reduced to 0). After the inserts, max_xor walks the pivots from the top.',
		},
		vi: {
			a: `Các số (1 đến ${MAX_COUNT} số, mỗi số 0..${MAX_VALUE})`,
			err: `Nhập từ 1 đến ${MAX_COUNT} số nguyên từ 0 đến ${MAX_VALUE}.`,
			note: 'Các hàng basis[b] là các vector đã lưu; vector basis[b] có bit cao nhất ở vị trí b (màu hổ phách). Dải bên dưới là dữ liệu vào: xanh lá = độc lập (đã lưu), xám = phụ thuộc (bị khử về 0). Sau khi chèn xong, max_xor duyệt các chốt từ cao xuống.',
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(EXAMPLE.join(' '));
	let input = $state<number[]>([...EXAMPLE]);
	let error = $state(false);
	const steps = $derived(collect(xorBasisSteps(input)));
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
		const n = 3 + Math.floor(Math.random() * (MAX_COUNT - 2));
		const out: number[] = [];
		for (let i = 0; i < n; i++) {
			// every third number is the XOR of two earlier ones, so dependent inputs show up
			if (i >= 2 && Math.random() < 0.34) out.push(out[Math.floor(Math.random() * i)] ^ out[Math.floor(Math.random() * i)]);
			else out.push(1 + Math.floor(Math.random() * 31));
		}
		apply(out.join(' '));
	}
</script>

<Bits {steps} code={CODE} {messages} {lang} hashKey="xorbasis" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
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
</Bits>
