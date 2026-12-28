<script lang="ts">
	/** Visualizer of the Quantum Algorithms page: grover_state of templates/advanced/grover-simulator.cpp, one oracle or diffusion per step. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { GROVER_CODE, GROVER_EXAMPLE, groverSteps, groverLegend, messages } from './grover';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'n; marked states; k — n from 1 to 4, states from 0 to 2^n − 1, k from 0 to 8',
			err: 'Write n; marked states; k, for example 3; 5; 3. n is 1 to 4, the marked states are distinct numbers from 0 to 2^n − 1 (or none), k is 0 to 8.',
			note: 'Row = the 2^n amplitudes after one oracle or one diffusion; columns = basis states |x⟩, last column = probability of measuring a marked state. Purple = marked state, red = sign just flipped by the oracle, amber = just reflected about the mean.',
		},
		vi: {
			hint: 'n; các trạng thái đánh dấu; k — n từ 1 đến 4, trạng thái từ 0 đến 2^n − 1, k từ 0 đến 8',
			err: 'Bạn hãy nhập n; các trạng thái đánh dấu; k, ví dụ 3; 5; 3. n từ 1 đến 4, các trạng thái đánh dấu là các số khác nhau từ 0 đến 2^n − 1 (có thể để trống), k từ 0 đến 8.',
			note: 'Mỗi hàng là 2^n biên độ sau một lần oracle hoặc một lần khuếch tán; mỗi cột là một trạng thái cơ sở |x⟩, cột cuối là xác suất đo được trạng thái đánh dấu. Tím = trạng thái đánh dấu, đỏ = vừa bị oracle đổi dấu, hổ phách = vừa phản xạ qua trung bình.',
		},
	};
	const text = $derived(T[lang]);
	const EX = `${GROVER_EXAMPLE.n}; ${GROVER_EXAMPLE.marked.join(' ')}; ${GROVER_EXAMPLE.k}`;

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	function parse(s: string): { n: number; marked: number[]; k: number } | null {
		const parts = s.split(';').map((p) => p.trim());
		if (parts.length !== 3) return null;
		const n = Number(parts[0]);
		const k = Number(parts[2]);
		if (!Number.isInteger(n) || n < 1 || n > 4 || !Number.isInteger(k) || k < 0 || k > 8) return null;
		const marked = parts[1] === '' ? [] : parts[1].split(/[\s,]+/).filter(Boolean).map(Number);
		if (!marked.every((x) => Number.isInteger(x) && x >= 0 && x < 2 ** n) || new Set(marked).size !== marked.length) return null;
		return { n, marked, k };
	}
	const steps = $derived.by(() => {
		const p = parse(input) ?? GROVER_EXAMPLE;
		return collect(groverSteps(p.n, p.marked, p.k, lang));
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
		const n = 2 + r(3);
		const N = 2 ** n;
		const M = 1 + r(Math.max(1, N / 4));
		const all = Array.from({ length: N }, (_, x) => x).sort(() => Math.random() - 0.5);
		apply(`${n}; ${all.slice(0, M).sort((a, b) => a - b).join(' ')}; ${1 + r(5)}`);
	}
</script>

<DpTable {steps} code={GROVER_CODE} {messages} {lang} hashKey="grover" hashInput={input} onhashinput={(s) => apply(s)} note={text.note} legend={groverLegend(lang, true)}>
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
