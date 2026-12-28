<script lang="ts">
	/** Bitset subset sums (bits engine) running subset_sums + add_copies of templates/dp/bitset-reachability-shift.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import Bits from '../engines/bits/Bits.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { bitsetSteps, CODE, EXAMPLE, legend, messages, parseSizes } from './bitset';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			a: 'Component sizes (sum at most 15)',
			err: 'Enter 1 to 15 positive whole numbers whose sum is at most 15.',
			note: 'Bit x of reach = "sum x is reachable" (bit 0 on the right). Each piece shifts the row left by take · s and ORs it in. The strip lists the shifts done so far (copies × size).',
		},
		vi: {
			a: 'Cỡ các thành phần (tổng không quá 15)',
			err: 'Nhập từ 1 đến 15 số nguyên dương có tổng không quá 15.',
			note: 'Bit x của reach = "đạt được tổng x" (bit 0 ở bên phải). Mỗi phần dịch hàng sang trái take · s rồi OR vào. Dải bên dưới liệt kê các phép dịch đã làm (số bản × cỡ).',
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(EXAMPLE.join(' '));
	let input = $state<number[]>([...EXAMPLE]);
	let error = $state(false);
	const steps = $derived(collect(bitsetSteps(input)));
	const hashInput = $derived(input.join(','));

	function apply(s = raw) {
		const got = parseSizes(s);
		error = got === null;
		if (got) {
			input = got;
			raw = got.join(' ');
		}
	}
	function restore(s: string) {
		if (parseSizes(s.replace(/,/g, ' '))) apply(s.replace(/,/g, ' '));
	}
	function randomize() {
		const total = 8 + Math.floor(Math.random() * 8); // 8..15
		const out: number[] = [];
		let left = total;
		while (left > 0) {
			const s = Math.min(left, 1 + Math.floor(Math.random() * (Math.random() < 0.6 ? 2 : 6)));
			out.push(s);
			left -= s;
		}
		apply(out.join(' '));
	}
</script>

<Bits {steps} code={CODE} {messages} {lang} hashKey="bitset" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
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
