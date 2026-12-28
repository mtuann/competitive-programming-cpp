<script lang="ts">
	/** Visualizer of the Inclusion-Exclusion page: count_multiples_any over every subset mask (bits engine). */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import Bits from '../engines/bits/Bits.svelte';
	import { EXAMPLE, PIE_CODE, messages, pieLegendOf, pieSteps, type PieInput } from './pie';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: '"n; a[0] a[1] ..." with 1 ≤ n ≤ 1000 and 1 to 4 values 1 ≤ a[i] ≤ 100',
			err: 'Give "n; a[0] a[1] ...": a whole number 1 ≤ n ≤ 1000, then 1 to 4 whole numbers from 1 to 100.',
			note: 'Each row is one subset mask: the bit columns show which a[i] are chosen (bit i ↔ a[i], the strip below). The cells give the lcm of the chosen values, the sign from the number of chosen values, floor(n / lcm) and the running total.',
		},
		vi: {
			hint: '"n; a[0] a[1] ..." với 1 ≤ n ≤ 1000 và 1 đến 4 giá trị 1 ≤ a[i] ≤ 100',
			err: 'Bạn cần nhập "n; a[0] a[1] ...": số nguyên 1 ≤ n ≤ 1000, rồi 1 đến 4 số nguyên từ 1 đến 100.',
			note: 'Mỗi hàng là một mask tập con: các cột bit cho biết a[i] nào được chọn (bit i ↔ a[i], dải bên dưới). Các ô cho lcm của các giá trị được chọn, dấu theo số phần tử được chọn, floor(n / lcm) và tổng đang tích lũy.',
		},
	};
	const text = $derived(T[lang]);
	const show = (p: PieInput) => `${p.n}; ${p.a.join(' ')}`;
	const EX = show(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): PieInput | null {
		const parts = s.split(';');
		if (parts.length !== 2) return null;
		const n = Number(parts[0].trim());
		const a = parts[1].split(/[\s,]+/).filter(Boolean).map(Number);
		if (!Number.isInteger(n) || n < 1 || n > 1000) return null;
		if (a.length < 1 || a.length > 4 || a.some((v) => !Number.isInteger(v) || v < 1 || v > 100)) return null;
		return { n, a };
	}
	const steps = $derived(collect(pieSteps(parse(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const k = 2 + r(3);
		const a = Array.from({ length: k }, () => 2 + r(12));
		apply(`${20 + r(181)}; ${a.join(' ')}`);
	}
</script>

<Bits {steps} code={PIE_CODE} {messages} {lang} legend={pieLegendOf(steps, lang)} hashKey="pie" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
</Bits>
