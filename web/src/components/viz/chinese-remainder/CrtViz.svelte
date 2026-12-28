<script lang="ts">
	/** Visualizer of the Chinese Remainder page: crt_system folding congruences, one table row per congruence. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CRT_CODE, EXAMPLE, crtSteps, messages, type Eq } from './crt';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'up to 4 congruences "a m", separated by ";", with 1 ≤ m ≤ 60 and 0 ≤ a ≤ 999',
			err: 'Give 1 to 4 pairs "a m" separated by ";", whole numbers with 1 ≤ m ≤ 60 and 0 ≤ a ≤ 999.',
			note: 'Row #i is the congruence x ≡ a_i (mod m_i). g = gcd(M, m_i), diff = a_i − a, t = the shift; (a, M) is the merged class after this row: x ≡ a (mod M).',
		},
		vi: {
			hint: 'tối đa 4 phương trình đồng dư "a m", ngăn cách bởi ";", với 1 ≤ m ≤ 60 và 0 ≤ a ≤ 999',
			err: 'Bạn cần nhập 1 đến 4 cặp "a m" ngăn cách bởi ";", là số nguyên với 1 ≤ m ≤ 60 và 0 ≤ a ≤ 999.',
			note: 'Hàng #i là phương trình x ≡ a_i (mod m_i). g = gcd(M, m_i), diff = a_i − a, t = bước dịch; (a, M) là lớp sau khi gộp hàng này: x ≡ a (mod M).',
		},
	};
	const text = $derived(T[lang]);
	const show = (eqs: Eq[]) => eqs.map(([a, m]) => `${a} ${m}`).join('; ');
	const EX = show(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): Eq[] | null {
		const parts = s.split(';').map((p) => p.trim()).filter(Boolean);
		if (parts.length < 1 || parts.length > 4) return null;
		const eqs: Eq[] = [];
		for (const p of parts) {
			const v = p.split(/[\s,]+/).filter(Boolean).map(Number);
			if (v.length !== 2 || v.some((x) => !Number.isInteger(x))) return null;
			const [a, m] = v;
			if (m < 1 || m > 60 || a < 0 || a > 999) return null;
			eqs.push([a, m]);
		}
		return eqs;
	}
	const steps = $derived(collect(crtSteps(parse(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const g = 1 + r(4);
		const k = 2 + r(2);
		const x = r(500);
		const eqs: Eq[] = [];
		for (let i = 0; i < k; i++) {
			const m = Math.min(60, g * (2 + r(8)));
			eqs.push([r(4) === 0 ? r(m) : x % m, m]);
		}
		apply(show(eqs));
	}
</script>

<DpTable {steps} code={CRT_CODE} {messages} {lang} hashKey="crt" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
