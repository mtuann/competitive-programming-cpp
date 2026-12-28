<script lang="ts">
	/** Visualizer of the Modular Arithmetic page: pow_mod(a, e, m) bit by bit (bits engine). */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import Bits from '../engines/bits/Bits.svelte';
	import { EXAMPLE, POW_CODE, messages, powMod } from './powmod';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'a e m with 0 ≤ a ≤ 10^6, 0 ≤ e ≤ 255, 1 ≤ m ≤ 1000',
			err: 'Give three whole numbers a e m with 0 ≤ a ≤ 1000000, 0 ≤ e ≤ 255 and 1 ≤ m ≤ 1000.',
			note: 'Top row: the exponent e in binary, the bit of this round highlighted, bits already used in green. The strip lists a, a², a⁴, … modulo m; the green ones are multiplied into the result.',
		},
		vi: {
			hint: 'a e m với 0 ≤ a ≤ 10^6, 0 ≤ e ≤ 255, 1 ≤ m ≤ 1000',
			err: 'Bạn cần nhập ba số nguyên a e m với 0 ≤ a ≤ 1000000, 0 ≤ e ≤ 255 và 1 ≤ m ≤ 1000.',
			note: 'Hàng trên: số mũ e ở hệ nhị phân, bit của vòng này được tô sáng, các bit đã dùng màu xanh lá. Dải bên dưới liệt kê a, a², a⁴, … modulo m; các ô xanh lá được nhân vào result.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.a} ${EXAMPLE.e} ${EXAMPLE.m}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): [number, number, number] | null {
		const p = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		if (p.length !== 3 || p.some((v) => !Number.isInteger(v))) return null;
		const [a, e, m] = p;
		if (a < 0 || a > 1e6 || e < 0 || e > 255 || m < 1 || m > 1000) return null;
		return [a, e, m];
	}
	const steps = $derived.by(() => {
		const [a, e, m] = parse(input) ?? [EXAMPLE.a, EXAMPLE.e, EXAMPLE.m];
		return collect(powMod(a, e, m, lang));
	});

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		apply(`${2 + r(20)} ${5 + r(60)} ${7 + r(90)}`);
	}
</script>

<Bits {steps} code={POW_CODE} {messages} {lang} hashKey="pow-mod" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
