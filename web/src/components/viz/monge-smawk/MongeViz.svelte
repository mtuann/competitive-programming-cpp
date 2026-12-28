<script lang="ts">
	/** Monge / SMAWK visualizer (dp-table engine): smawk() or monotone_minima() of templates/dp/smawk.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { DNC_CODE, dncSteps, EX, legend, messages, parseShops, randomShops, shopMatrix, SMAWK_CODE, smawkSteps } from './monge';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			input: 'x (houses, sorted) | y (shops, sorted) | c (prices): A[i][j] = (x[i] − y[j])² + c[j]',
			err: 'Enter three lists separated by |: 1–6 sorted x in 0..9, 1–8 sorted y in 0..9, one price 0..20 per shop.',
			algo: 'Algorithm',
			smawk: 'SMAWK',
			dnc: 'Divide and conquer',
			note: 'Row i, column j holds A[i][j]. Green = row minimum found; gray = rows or columns outside the current subproblem.',
		},
		vi: {
			input: 'x (nhà, đã sắp) | y (cửa hàng, đã sắp) | c (giá): A[i][j] = (x[i] − y[j])² + c[j]',
			err: 'Nhập ba danh sách cách nhau bởi |: 1–6 số x đã sắp trong 0..9, 1–8 số y đã sắp trong 0..9, mỗi cửa hàng một giá 0..20.',
			algo: 'Thuật toán',
			smawk: 'SMAWK',
			dnc: 'Chia để trị',
			note: 'Hàng i, cột j chứa A[i][j]. Xanh lá = đã tìm được cực tiểu hàng; xám = hàng hoặc cột ngoài bài toán con hiện tại.',
		},
	};
	const text = $derived(T[lang]);
	const show = (v: { x: number[]; y: number[]; c: number[] }) => `${v.x.join(' ')} | ${v.y.join(' ')} | ${v.c.join(' ')}`;
	let raw = $state(show(EX));
	let input = $state({ ...EX });
	let algo = $state<'smawk' | 'dnc'>('smawk');
	let error = $state(false);
	const A = $derived(shopMatrix(input.x, input.y, input.c));
	const steps = $derived(collect(algo === 'smawk' ? smawkSteps(A) : dncSteps(A)));
	const code = $derived(algo === 'smawk' ? SMAWK_CODE : DNC_CODE);
	const hashInput = $derived(`${algo};${input.x.join(',')};${input.y.join(',')};${input.c.join(',')}`);

	function apply(s = raw) {
		const got = parseShops(s);
		error = got === null;
		if (got) {
			input = got;
			raw = show(got);
		}
	}
	function restore(h: string) {
		const [a, x, y, c] = h.split(';');
		if (a === 'smawk' || a === 'dnc') algo = a;
		if (x !== undefined && y !== undefined && c !== undefined) apply(`${x.replace(/,/g, ' ')} | ${y.replace(/,/g, ' ')} | ${c.replace(/,/g, ' ')}`);
	}
	function randomize() {
		apply(show(randomShops(Math.random)));
	}
</script>

<DpTable {steps} {code} {messages} {lang} hashKey="monge-smawk" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.input}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.algo}</span>
			<select bind:value={algo}>
				<option value="smawk">{text.smawk}</option>
				<option value="dnc">{text.dnc}</option>
			</select>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(show(EX))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
