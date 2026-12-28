<script lang="ts">
	/** Visualizer of the Linear Recurrence page: mat_pow on the 2 x 2 companion matrix, one band per loop iteration. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { EXAMPLE, POW_CODE, matPowSteps, messages, type Rec } from './matpow';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'c1 c2 f0 f1 n for f(i) = c1·f(i−1) + c2·f(i−2); 0 ≤ c ≤ 5, 0 ≤ f ≤ 9, 1 ≤ n ≤ 40',
			err: 'Give five whole numbers c1 c2 f0 f1 n with 0 ≤ c1, c2 ≤ 5, 0 ≤ f0, f1 ≤ 9 and 1 ≤ n ≤ 40.',
			note: 'Each band of two rows is one loop iteration: e and its last bit, R = result after the if (a 2 × 2 matrix), B = base after the squaring. Values are modulo 1e9+7.',
		},
		vi: {
			hint: 'c1 c2 f0 f1 n cho f(i) = c1·f(i−1) + c2·f(i−2); 0 ≤ c ≤ 5, 0 ≤ f ≤ 9, 1 ≤ n ≤ 40',
			err: 'Bạn cần nhập năm số nguyên c1 c2 f0 f1 n với 0 ≤ c1, c2 ≤ 5, 0 ≤ f0, f1 ≤ 9 và 1 ≤ n ≤ 40.',
			note: 'Mỗi dải hai hàng là một vòng lặp: e và bit cuối của nó, R = result sau lệnh if (ma trận 2 × 2), B = base sau khi bình phương. Các giá trị lấy modulo 1e9+7.',
		},
	};
	const text = $derived(T[lang]);
	const show = (r: Rec) => `${r.c1} ${r.c2} ${r.f0} ${r.f1} ${r.n}`;
	const EX = show(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): Rec | null {
		const v = s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		if (v.length !== 5 || v.some((x) => !Number.isInteger(x))) return null;
		const [c1, c2, f0, f1, n] = v;
		if (c1 < 0 || c1 > 5 || c2 < 0 || c2 > 5 || f0 < 0 || f0 > 9 || f1 < 0 || f1 > 9 || n < 1 || n > 40) return null;
		return { c1, c2, f0, f1, n };
	}
	const steps = $derived(collect(matPowSteps(parse(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		apply(show({ c1: 1 + r(3), c2: r(3), f0: r(4), f1: 1 + r(4), n: 5 + r(26) }));
	}
</script>

<DpTable {steps} code={POW_CODE} {messages} {lang} hashKey="mat-pow" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
