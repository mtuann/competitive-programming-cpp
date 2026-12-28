<script lang="ts">
	/** Interactive open-groups DP (dp-table engine) running count_by_cost of templates/dp/open-groups-dp.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import type { Lang } from '../kit/types';
	import { CODE, EXAMPLE, messages, parseInput, stepsFor, tableLegend } from './open-groups';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { t: 'Skills (1–6 integers in 0..9)', x: 'Limit X (0..7)', err: 'Enter 1–6 skills from 0 to 9 and a limit X from 0 to 7.', note: 'Rows: j = teams still open; columns: c = penalty paid so far; a cell counts the ways. Blue: cells that just paid a gap. Purple: the layer after placing a coder. Green: the answer row (every team closed).' },
		vi: { t: 'Kỹ năng (1–6 số nguyên trong 0..9)', x: 'Giới hạn X (0..7)', err: 'Nhập 1–6 kỹ năng từ 0 đến 9 và giới hạn X từ 0 đến 7.', note: 'Hàng: j = số đội còn mở; cột: c = điểm phạt đã trả; mỗi ô đếm số cách. Xanh dương: ô vừa trả một khoảng cách. Tím: tầng sau khi xếp một người. Xanh lá: hàng đáp án (mọi đội đã đóng).' },
	};
	const text = $derived(T[lang]);
	let rawT = $state(EXAMPLE.t.join(' '));
	let rawX = $state(String(EXAMPLE.X));
	let input = $state({ t: [...EXAMPLE.t], X: EXAMPLE.X });
	let error = $state(false);
	const steps = $derived(stepsFor(input.t, input.X, lang));
	const hashInput = $derived(`${input.t.join(',')}|${input.X}`);

	function apply(t = rawT, x = rawX) {
		const got = parseInput(t, x);
		error = got === null;
		if (got) {
			input = got;
			rawT = got.t.join(' ');
			rawX = String(got.X);
		}
	}
	function restore(s: string) {
		const [t = '', x = ''] = s.split('|');
		if (parseInput(t.replace(/,/g, ' '), x)) apply(t.replace(/,/g, ' '), x);
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 3 + r(3);
		apply(Array.from({ length: n }, () => r(8)).join(' '), String(2 + r(5)));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} legend={tableLegend(lang)} hashKey="open-groups" {hashInput} onhashinput={restore} note={text.note}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.t}</span>
			<input type="text" bind:value={rawT} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field narrow">
			<span>{text.x}</span>
			<input type="text" bind:value={rawX} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} inputmode="numeric" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE.t.join(' '), String(EXAMPLE.X))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
