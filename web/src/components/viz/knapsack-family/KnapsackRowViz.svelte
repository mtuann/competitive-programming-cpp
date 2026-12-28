<script lang="ts">
	/** 1D knapsack (dp-table engine) running knapsack_01 / knapsack_unbounded of templates/dp/knapsack-01.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, parseItems, row1dSteps, rowLegend, rowMessages, type Items, type Mode } from './knapsack';

	let { lang = 'en', mode: startMode = 'down' }: { lang?: Lang; mode?: Mode } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			items: 'Items weight:value (1–4, weight 1..9, value 1..20)',
			W: 'Capacity W (0..12)',
			mode: 'Loop',
			down: '0/1: downward (knapsack_01)',
			up: 'unbounded: upward (knapsack_unbounded)',
			wrong: '0/1 code with an upward loop (wrong)',
			err: 'Enter 1–4 items as weight:value (weight 1..9, value 1..20) and a capacity W from 0 to 12.',
			note: 'Top row: dp before the current item. Bottom row: dp being updated. Purple cells already contain the current item; a red read means the same item is taken twice.',
		},
		vi: {
			items: 'Các món khối_lượng:giá_trị (1–4 món, khối lượng 1..9, giá trị 1..20)',
			W: 'Sức chứa W (0..12)',
			mode: 'Vòng lặp',
			down: '0/1: đi xuống (knapsack_01)',
			up: 'không giới hạn: đi lên (knapsack_unbounded)',
			wrong: 'code 0/1 với vòng lặp đi lên (sai)',
			err: 'Nhập 1–4 món dạng khối_lượng:giá_trị (khối lượng 1..9, giá trị 1..20) và sức chứa W từ 0 đến 12.',
			note: 'Hàng trên: dp trước món đang xét. Hàng dưới: dp đang được cập nhật. Ô tím đã chứa món đang xét; một lần đọc màu đỏ nghĩa là cùng một món bị lấy hai lần.',
		},
	};
	const text = $derived(T[lang]);
	const show = (it: Items) => it.w.map((w, i) => `${w}:${it.v[i]}`).join(' ');
	let rawI = $state(show(EXAMPLE));
	let rawW = $state(String(EXAMPLE.W));
	// svelte-ignore state_referenced_locally (the prop only sets the starting value)
	let mode = $state<Mode>(startMode);
	let input = $state<Items>({ ...EXAMPLE });
	let error = $state(false);
	const steps = $derived(collect(row1dSteps(input, mode, lang)));
	const hashInput = $derived(`${show(input).replace(/ /g, ',')}|${input.W}|${mode}`);

	function apply(i = rawI, w = rawW) {
		const got = parseItems(i, w);
		error = got === null;
		if (got) {
			input = got;
			rawI = show(got);
			rawW = String(got.W);
		}
	}
	function restore(s: string) {
		const [i = '', w = '', m = ''] = s.split('|');
		if (m === 'down' || m === 'up' || m === 'wrong') mode = m;
		if (parseItems(i.replace(/,/g, ' '), w)) apply(i.replace(/,/g, ' '), w);
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 2 + r(2);
		const items = Array.from({ length: n }, () => `${1 + r(5)}:${1 + r(9)}`).join(' ');
		apply(items, String(5 + r(6)));
	}
</script>

<DpTable {steps} code={CODE[mode]} messages={rowMessages} {lang} hashKey="knapsack-row" {hashInput} onhashinput={restore} note={text.note} legend={rowLegend(lang, mode)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.items}</span>
			<input type="text" bind:value={rawI} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.W}</span>
			<input type="text" bind:value={rawW} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} inputmode="numeric" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.mode}</span>
			<select bind:value={mode}>
				<option value="down">{text.down}</option>
				<option value="up">{text.up}</option>
				<option value="wrong">{text.wrong}</option>
			</select>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(show(EXAMPLE), String(EXAMPLE.W))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
