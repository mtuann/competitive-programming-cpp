<script lang="ts">
	/** Visualizer of the BSGS / Discrete Log page: discrete_log(a, b, m) of the template, gcd reduction then baby and giant steps. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { BSGS_CODE, EXAMPLE, MAX_M, bsgsSteps, messages } from './bsgs';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: `a b m, with 1 ≤ m ≤ ${MAX_M}`,
			err: `Give three integers a b m with 1 ≤ m ≤ ${MAX_M} and 0 ≤ a, b < m.`,
			note: 'With gcd(a, m) > 1 the table first shows the reduction steps (g, b, m, add, k). Then row a^q holds the baby steps and row b·a^(−np) the giant steps; a giant value that equals a baby value a^q gives y = p·n + q.',
		},
		vi: {
			hint: `a b m, với 1 ≤ m ≤ ${MAX_M}`,
			err: `Bạn cần nhập ba số nguyên a b m với 1 ≤ m ≤ ${MAX_M} và 0 ≤ a, b < m.`,
			note: 'Khi gcd(a, m) > 1, bảng trước hết cho các bước rút gọn (g, b, m, add, k). Sau đó hàng a^q chứa các bước nhỏ và hàng b·a^(−np) chứa các bước lớn; một giá trị bước lớn bằng giá trị bước nhỏ a^q cho y = p·n + q.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${EXAMPLE.a} ${EXAMPLE.b} ${EXAMPLE.m}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): [number, number, number] | null {
		const v = s.trim().split(/[\s,]+/).map(Number);
		if (v.length !== 3 || !v.every(Number.isInteger)) return null;
		const [a, b, m] = v;
		return m >= 1 && m <= MAX_M && a >= 0 && a < m && b >= 0 && b < m ? [a, b, m] : null;
	}
	const steps = $derived(collect(bsgsSteps(...(parse(input) ?? [EXAMPLE.a, EXAMPLE.b, EXAMPLE.m]))));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s.trim();
			raw = s.trim();
		}
	}
	function randomize() {
		const m = 2 + Math.floor(Math.random() * 120);
		const a = Math.floor(Math.random() * m);
		let b = 1 % m;
		const e = Math.floor(Math.random() * m);
		for (let i = 0; i < e; i++) b = (b * a) % m;
		apply(`${a} ${b} ${m}`);
	}
</script>

<DpTable {steps} code={BSGS_CODE} {messages} {lang} hashKey="bsgs" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
