<script lang="ts">
	/** Visualizer of the Simplex page: solve() of templates/advanced/simplex-max-ax-le-b.cpp, decision by decision. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CHEESE, SIMPLEX_CODE, formatLP, messages, parseLP, simplexSteps } from './simplex';
	import { tableauLegend } from './legend';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'maximize c; then rows a ≤ b — 1 to 3 variables, 1 to 4 rows, separated by semicolons',
			err: 'Write the objective, then 1 to 4 rows "a1 a2 <= b" with as many numbers as the objective (1 to 3), separated by semicolons; numbers up to 1000 in absolute value. Example: 3 2; 1 1 <= 4; 1 0 <= 2.',
			note: 'Rows are the basic variables, columns the nonbasic ones; row i reads x_row = b − Σ entry × x_column. Row z holds −(reduced costs): a negative entry means raising that column raises z. s1, s2, … are the slacks of the rows; x0 is the phase-1 variable.',
		},
		vi: {
			hint: 'cực đại c; sau đó các hàng a ≤ b — 1 đến 3 biến, 1 đến 4 hàng, ngăn cách bằng dấu chấm phẩy',
			err: 'Bạn cần ghi hàm mục tiêu, rồi 1 đến 4 hàng "a1 a2 <= b" có số lượng số bằng hàm mục tiêu (1 đến 3), ngăn cách bằng dấu chấm phẩy; mỗi số có trị tuyệt đối không quá 1000. Ví dụ: 3 2; 1 1 <= 4; 1 0 <= 2.',
			note: 'Mỗi hàng là một biến cơ sở, mỗi cột là một biến phi cơ sở; hàng i đọc là x_hàng = b − Σ hệ số × x_cột. Hàng z chứa −(chi phí rút gọn): hệ số âm nghĩa là tăng cột đó thì z tăng. s1, s2, … là biến bù của các hàng; x0 là biến của pha 1.',
		},
	};
	const text = $derived(T[lang]);
	const EX = formatLP(CHEESE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);

	const steps = $derived(collect(simplexSteps(parseLP(input) ?? CHEESE)));

	function apply(s = raw) {
		error = parseLP(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 2 + r(2);
		const m = 2 + r(3);
		const c = Array.from({ length: n }, () => r(5) + 1);
		const rows = Array.from({ length: m }, () => `${Array.from({ length: n }, () => r(5) - 1).join(' ')} <= ${r(4) === 0 ? -r(4) : r(9)}`);
		apply([c.join(' '), ...rows].join('; '));
	}
</script>

<DpTable {steps} code={SIMPLEX_CODE} {messages} {lang} hashKey="simplex" hashInput={input} onhashinput={(s) => apply(s)} note={text.note} legend={tableauLegend[lang]}>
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
