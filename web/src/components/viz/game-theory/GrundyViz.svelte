<script lang="ts">
	/** Grundy table of a subtraction game (dp-table engine), running templates/math/sprague-grundy-subtract-set.cpp. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, grundyTable, legend, messages, parseGame } from './grundy';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			moves: 'Moves S (1–4 distinct values in 1..9)',
			heaps: 'Heaps of one position (1–4 values in 0..12)',
			err: 'Enter 1–4 distinct moves from 1 to 9 and 1–4 heaps from 0 to 12.',
			note: 'One row: grundy[x] for x = 0..largest heap. Blue: the values the moves reach (label −s); a green arrow is a move to a value 0. At the end the heaps of the position are green and their values are xored.',
		},
		vi: {
			moves: 'Tập nước đi S (1–4 giá trị khác nhau trong 1..9)',
			heaps: 'Các đống của một thế cờ (1–4 giá trị trong 0..12)',
			err: 'Nhập 1–4 nước đi khác nhau từ 1 đến 9 và 1–4 đống từ 0 đến 12.',
			note: 'Một hàng: grundy[x] với x = 0..đống lớn nhất. Xanh dương: các giá trị mà nước đi chạm tới (nhãn −s); mũi tên xanh lá là nước đi tới giá trị 0. Cuối cùng các đống của thế cờ được tô xanh lá và giá trị của chúng được xor.',
		},
	};
	const text = $derived(T[lang]);
	let rawM = $state(EXAMPLE.moves.join(' '));
	let rawH = $state(EXAMPLE.heaps.join(' '));
	let input = $state({ moves: [...EXAMPLE.moves], heaps: [...EXAMPLE.heaps] });
	let error = $state(false);
	const steps = $derived(collect(grundyTable(input.moves, input.heaps, lang)));
	const hashInput = $derived(`${input.moves.join(',')}|${input.heaps.join(',')}`);

	function apply(m = rawM, h = rawH) {
		const got = parseGame(m, h);
		error = got === null;
		if (got) {
			input = got;
			rawM = got.moves.join(' ');
			rawH = got.heaps.join(' ');
		}
	}
	function restore(s: string) {
		const [m = '', h = ''] = s.split('|');
		if (parseGame(m.replace(/,/g, ' '), h.replace(/,/g, ' '))) apply(m.replace(/,/g, ' '), h.replace(/,/g, ' '));
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const ms = new Set<number>();
		const want = 1 + r(3);
		while (ms.size < want) ms.add(1 + r(6));
		const hs = Array.from({ length: 2 + r(2) }, () => r(13));
		apply([...ms].sort((a, b) => a - b).join(' '), hs.join(' '));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="grundy" {hashInput} onhashinput={restore} note={text.note} legend={legend[lang]}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.moves}</span>
			<input type="text" bind:value={rawM} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.heaps}</span>
			<input type="text" bind:value={rawH} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE.moves.join(' '), EXAMPLE.heaps.join(' '))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
