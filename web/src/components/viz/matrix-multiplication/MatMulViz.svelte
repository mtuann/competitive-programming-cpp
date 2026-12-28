<script lang="ts">
	/** Visualizer of the Matrix Multiplication page: mat_mul (i-k-j) or mat_mul_naive (i-j-k) on a small product. */
	import { untrack } from 'svelte';
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, formatInput, matMulSteps, messages, parseInput, type Order } from './matmul';
	import { legend } from './figures';

	let { lang = 'en', order: startOrder = 'ikj' }: { lang?: Lang; order?: Order } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'A | B, rows separated by ";", at most 4 × 4, entries 0..99',
			err: 'Write A | B with rows separated by ";", at most 4 rows and 4 columns each, whole numbers 0..99, and as many columns in A as rows in B.',
			order: 'Loop order',
			ikj: 'i-k-j (mat_mul)',
			ijk: 'i-j-k (mat_mul_naive)',
			note: 'B is top right, A bottom left, C bottom right: C[i][j] is in the row of A[i] and the column of B[j]. The light blue band is the part of B that the inner loop walks.',
		},
		vi: {
			hint: 'A | B, các hàng cách nhau bởi ";", tối đa 4 × 4, phần tử 0..99',
			err: 'Bạn cần viết A | B với các hàng cách nhau bởi ";", mỗi ma trận tối đa 4 hàng và 4 cột, số nguyên 0..99, và số cột của A bằng số hàng của B.',
			order: 'Thứ tự vòng lặp',
			ikj: 'i-k-j (mat_mul)',
			ijk: 'i-j-k (mat_mul_naive)',
			note: 'B ở trên bên phải, A ở dưới bên trái, C ở dưới bên phải: C[i][j] nằm trên hàng của A[i] và cột của B[j]. Dải xanh nhạt là phần của B mà vòng lặp trong đi qua.',
		},
	};
	const text = $derived(T[lang]);
	const EX = formatInput(EXAMPLE.A, EXAMPLE.B);

	let raw = $state(EX);
	let input = $state(EX);
	// The prop only seeds the select; later prop changes are not followed.
	let order = $state<Order>(untrack(() => startOrder));
	let error = $state(false);

	const parsed = $derived(parseInput(input) ?? EXAMPLE);
	const steps = $derived(collect(matMulSteps(parsed.A, parsed.B, order)));

	function apply(s = raw) {
		error = parseInput(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function fromHash(s: string) {
		const [o, rest] = s.split(':');
		if ((o === 'ikj' || o === 'ijk') && rest !== undefined) {
			order = o;
			apply(rest);
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 1 + r(3), m = 2 + r(2), p = 1 + r(3);
		const M = (a: number, b: number) => Array.from({ length: a }, () => Array.from({ length: b }, () => r(10)));
		apply(formatInput(M(n, m), M(m, p)));
	}
</script>

<DpTable {steps} code={CODE[order]} {messages} {lang} hashKey="mat-mul" hashInput={`${order}:${input}`} onhashinput={fromHash} note={text.note} legend={legend(lang)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.order}</span>
			<select bind:value={order}>
				<option value="ikj">{text.ikj}</option>
				<option value="ijk">{text.ijk}</option>
			</select>
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => { order = 'ikj'; apply(EX); }}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
