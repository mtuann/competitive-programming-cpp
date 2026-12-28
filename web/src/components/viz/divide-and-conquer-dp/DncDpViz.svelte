<script lang="ts">
	/** Divide and conquer DP visualizer (dp-table engine): partition_dp / compute_dnc_row of templates/dp/divide-and-conquer-dp.cpp on a CF 321E matrix. */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, dncSteps, EXAMPLE, legend, messages, parseMatrix, randomMatrix, showMatrix } from './dncdp';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			u: 'Matrix u (rows separated by /; symmetric, zero diagonal, digits 0..9, 1–7 people)',
			k: 'Gondolas k',
			err: 'Enter a symmetric matrix of 1 to 7 rows with digits 0..9 and zeros on the diagonal, and k from 1 to min(n, 4).',
			note: 'Rows dp[g] hold dp[g][i], the best way to put people 1..i into g gondolas; rows opt[g] hold the leftmost best split. Each call solves its middle state and splits the window of k for both halves.',
		},
		vi: {
			u: 'Ma trận u (các hàng cách nhau bởi /; đối xứng, đường chéo bằng 0, chữ số 0..9, 1–7 người)',
			k: 'Số cabin k',
			err: 'Nhập ma trận đối xứng 1 đến 7 hàng, chữ số 0..9, đường chéo bằng 0, và k từ 1 đến min(n, 4).',
			note: 'Hàng dp[g] chứa dp[g][i], cách tốt nhất xếp người 1..i vào g cabin; hàng opt[g] chứa điểm chia tốt nhất trái nhất. Mỗi lời gọi giải trạng thái ở giữa rồi chia cửa sổ k cho hai nửa.',
		},
	};
	const text = $derived(T[lang]);
	let raw = $state(showMatrix(EXAMPLE.u));
	let rawK = $state<number | string>(EXAMPLE.k);
	let input = $state({ u: EXAMPLE.u, k: EXAMPLE.k });
	let error = $state(false);
	const steps = $derived(collect(dncSteps(input.u, input.k)));
	const hashInput = $derived(`${input.k};${input.u.map((r) => r.join('')).join('-')}`);

	function apply(s = raw, ks: number | string = rawK) {
		const u = parseMatrix(s);
		const k = Number(ks);
		const ok = u !== null && Number.isInteger(k) && k >= 1 && k <= Math.min(u.length, 4);
		error = !ok;
		if (ok && u) {
			input = { u, k };
			raw = showMatrix(u);
			rawK = k;
		}
	}
	function restore(h: string) {
		const [k, m] = h.split(';');
		if (k !== undefined && m !== undefined) apply(m.split('-').map((r) => r.split('').join(' ')).join(' / '), k);
	}
	function randomize() {
		const n = 4 + Math.floor(Math.random() * 4);
		const k = 2 + Math.floor(Math.random() * 2);
		apply(showMatrix(randomMatrix(Math.random, n, 0, 3)), String(k));
	}
</script>

<DpTable {steps} code={CODE} {messages} {lang} hashKey="dnc-dp" {hashInput} onhashinput={restore} note={text.note} legend={legend(lang)}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{text.u}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field">
			<span>{text.k}</span>
			<input type="number" min="1" max="4" bind:value={rawK} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(showMatrix(EXAMPLE.u), String(EXAMPLE.k))}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
