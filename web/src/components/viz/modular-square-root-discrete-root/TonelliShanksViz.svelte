<script lang="ts">
	/** Tonelli-Shanks visualizer (dp-table engine) running sqrt_mod of templates/math/mod-sqrt-tonelli-shanks.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { EXAMPLE, TS_CODE, messages, parseInput, tsSteps } from './tonelli-shanks';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'a p (p prime, up to 1 000 000)',
			err: 'Enter an integer a and a prime p from 2 to 1 000 000, for example "5 41".',
			note: 'One row per state of the loop. m: the current power-of-two bound, c: an element of order exactly 2^m, t: the error (r² ≡ a·t), r: the candidate root, i: the order exponent of t (t has order 2^i), b: the correction. The two green columns must always be equal: that is the invariant.',
		},
		vi: {
			input: 'a p (p nguyên tố, tối đa 1 000 000)',
			err: 'Nhập một số nguyên a và một số nguyên tố p từ 2 đến 1 000 000, ví dụ "5 41".',
			note: 'Mỗi hàng là một trạng thái của vòng lặp. m: cận lũy thừa của 2 hiện tại, c: phần tử có cấp đúng 2^m, t: phần sai lệch (r² ≡ a·t), r: căn ứng viên, i: số mũ cấp của t (t có cấp 2^i), b: hệ số sửa. Hai cột xanh luôn phải bằng nhau: đó là bất biến.',
		},
	};
	const text = $derived(T[lang]);
	const example = `${EXAMPLE.a} ${EXAMPLE.p}`;
	let raw = $state(example);
	let input = $state(EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(tsSteps(input.a, input.p), 400));

	function apply(s = raw) {
		const got = parseInput(s);
		error = got === null;
		if (got !== null) {
			input = got;
			raw = `${got.a} ${got.p}`;
		}
	}
	function randomize() {
		const primes = [17, 41, 73, 97, 113, 193, 257, 337, 641, 7681, 12289, 40961, 65537, 786433];
		const p = primes[Math.floor(Math.random() * primes.length)];
		const x = 1 + Math.floor(Math.random() * (p - 1));
		apply(`${(x * x) % p} ${p}`);
	}
</script>

<DpTable {steps} code={TS_CODE} {messages} {lang} hashKey="ts" hashInput={`${input.a} ${input.p}`} onhashinput={(s) => parseInput(s) !== null && apply(s)} note={text.note} cellWidth={64}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.input})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(example)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
