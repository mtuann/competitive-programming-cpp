<script lang="ts">
	/** Newton inverse of a formal power series (templates/math/fps-inv-newton.cpp) on the dp-table engine. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, inverseSteps, messages } from './fps';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'coefficients a₀ a₁ … (integers −3..3, a₀ = 1 or −1), then n (e.g. 1 -1 -1 ; 8)',
			err: '1–8 integer coefficients in −3..3 with a₀ = ±1, and n in 1..8.',
			note: 'Columns: coefficients of 1, x, x², … modulo 998244353, shown as signed numbers (−1 is 998244352). Rows: A, the current B, the product A·B, 2 − A·B and the new B.',
		},
		vi: {
			hint: 'các hệ số a₀ a₁ … (số nguyên −3..3, a₀ = 1 hoặc −1), rồi n (ví dụ 1 -1 -1 ; 8)',
			err: '1–8 hệ số nguyên trong −3..3 với a₀ = ±1, và n trong 1..8.',
			note: 'Cột: hệ số của 1, x, x², … modulo 998244353, hiện dưới dạng số có dấu (−1 là 998244352). Hàng: A, B hiện tại, tích A·B, 2 − A·B và B mới.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.a.join(' ')} ; ${EXAMPLE.n}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): { a: number[]; n: number } | null {
		const [left, right] = s.split(';');
		if (right === undefined) return null;
		const a = left.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		const n = Number(right.trim());
		if (a.length < 1 || a.length > 8 || !Number.isInteger(n) || n < 1 || n > 8) return null;
		if (a.some((x) => !Number.isInteger(x) || x < -3 || x > 3) || Math.abs(a[0]) !== 1) return null;
		return { a, n };
	}
	const steps = $derived.by(() => {
		const p = parse(input) ?? parse(EX)!;
		return collect(inverseSteps(p.a, p.n, lang));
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
		const len = 2 + r(3);
		const a = [r(2) ? 1 : -1, ...Array.from({ length: len - 1 }, () => r(5) - 2)];
		apply(`${a.join(' ')} ; ${4 + r(5)}`);
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="fps-inv" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
