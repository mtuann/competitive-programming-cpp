<script lang="ts">
	/** Visualizer of the Berlekamp-Massey / Kitamasa page: kitamasa_xk, one row per squaring or multiplication by x. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { KIT_CODE, KIT_EXAMPLE, kitamasaSteps, messages, type KitInput } from './kitamasa';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'k; c1 … cd; a0 … a(d−1) with 1 ≤ d ≤ 5, 0 ≤ k ≤ 500, |values| ≤ 9',
			err: 'Give three groups separated by ";": k (0 to 500), then d coefficients c1 … cd, then d start terms (1 ≤ d ≤ 5, whole numbers between −9 and 9).',
			note: 'Row "a" holds a(0..d−1). Each row below is r = x^e reduced modulo f(x) = x^d − c1 x^(d−1) − … − cd: the column under x^i is p(i). The last row is a(k) = Σ p(i) a(i). Values are modulo 998244353 (large ones shown as negative when that is shorter).',
		},
		vi: {
			hint: 'k; c1 … cd; a0 … a(d−1) với 1 ≤ d ≤ 5, 0 ≤ k ≤ 500, |giá trị| ≤ 9',
			err: 'Bạn cần nhập ba nhóm cách nhau bởi dấu ";": k (0 đến 500), rồi d hệ số c1 … cd, rồi d số hạng đầu (1 ≤ d ≤ 5, số nguyên từ −9 đến 9).',
			note: 'Hàng "a" là a(0..d−1). Mỗi hàng bên dưới là r = x^e đã rút gọn modulo f(x) = x^d − c1 x^(d−1) − … − cd: cột dưới x^i là p(i). Hàng cuối là a(k) = Σ p(i) a(i). Giá trị lấy modulo 998244353 (số lớn được hiển thị là số âm khi ngắn hơn).',
		},
	};
	const text = $derived(T[lang]);
	const show = (x: KitInput) => `${x.k}; ${x.c.slice(1).join(' ')}; ${x.a.join(' ')}`;
	const EX = show(KIT_EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): KitInput | null {
		const parts = s.split(';').map((p) => p.trim().split(/[\s,]+/).filter(Boolean).map(Number));
		if (parts.length !== 3 || parts[0].length !== 1) return null;
		const [[k], c, a] = parts;
		const d = c.length;
		if (!Number.isInteger(k) || k < 0 || k > 500 || d < 1 || d > 5 || a.length !== d) return null;
		if ([...c, ...a].some((x) => !Number.isInteger(x) || x < -9 || x > 9)) return null;
		return { k, c: [0, ...c], a };
	}
	const steps = $derived(collect(kitamasaSteps(parse(input) ?? KIT_EXAMPLE)));

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const d = 1 + r(4);
		apply(show({ k: 5 + r(60), c: [0, ...Array.from({ length: d }, () => r(3))], a: Array.from({ length: d }, () => r(4)) }));
	}
</script>

<DpTable {steps} code={KIT_CODE} {messages} {lang} hashKey="kitamasa" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
