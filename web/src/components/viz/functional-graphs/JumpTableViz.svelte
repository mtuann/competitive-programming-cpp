<script lang="ts">
	/**
	 * The jump table of a functional graph and one k-th successor query (dp-table engine).
	 * Input: next[0..n-1] (n <= 8), then "; x k" with k <= 15. MDX: <JumpTableViz client:visible lang="en" />.
	 */
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { EXAMPLE_NEXT, EXAMPLE_QUERY, JUMPS_CODE, VIZ_MAX_K, jumpMessages, jumpSteps } from './functional-graphs';

	let { lang = 'en' }: { lang?: Lang } = $props();

	const T = {
		en: {
			hint: 'next[0..n-1], then ; x k (e.g. 1 2 3 4 5 6 2 1 ; 7 11)',
			err: '2–8 successors, each a vertex 0..n-1, then a start x in 0..n-1 and k in 0..15.',
			note: 'Rows: level j (a jump of 2^j steps); columns: vertex v. Each cell reads two cells of the row above.',
		},
		vi: {
			hint: 'next[0..n-1], rồi ; x k (ví dụ 1 2 3 4 5 6 2 1 ; 7 11)',
			err: '2–8 đỉnh kế, mỗi đỉnh trong 0..n-1, rồi đỉnh xuất phát x trong 0..n-1 và k trong 0..15.',
			note: 'Hàng: mức j (một bước nhảy dài 2^j); cột: đỉnh v. Mỗi ô đọc hai ô của hàng ngay trên.',
		},
	};
	const text = $derived(T[lang]);
	const labels = $derived(playerLabels[lang]);
	const EXAMPLE = `${EXAMPLE_NEXT.join(' ')} ; ${EXAMPLE_QUERY.x} ${EXAMPLE_QUERY.k}`;

	let raw = $state(EXAMPLE);
	let input = $state(EXAMPLE);
	let error = $state(false);

	function parse(s: string): { next: number[]; x: number; k: number } | null {
		const [left, right] = s.split(';');
		if (right === undefined) return null;
		const next = left.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		const q = right.trim().split(/[\s,]+/).filter(Boolean).map(Number);
		const n = next.length;
		if (n < 2 || n > 8 || q.length !== 2) return null;
		if (next.some((v) => !Number.isInteger(v) || v < 0 || v >= n)) return null;
		const [x, k] = q;
		if (!Number.isInteger(x) || x < 0 || x >= n || !Number.isInteger(k) || k < 0 || k > VIZ_MAX_K) return null;
		return { next, x, k };
	}
	const steps = $derived.by(() => {
		const p = parse(input) ?? parse(EXAMPLE)!;
		return collect(jumpSteps(p.next, p.x, p.k, lang));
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
		const n = 5 + r(4);
		const next = Array.from({ length: n }, () => r(n));
		apply(`${next.join(' ')} ; ${r(n)} ${1 + r(VIZ_MAX_K)}`);
	}
</script>

<DpTable {steps} code={JUMPS_CODE} messages={jumpMessages} {lang} hashKey="fg-jumps" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE)}>{labels.example}</button>
		</div>
		{#if error}<p class="cpv-error">{text.err}</p>{/if}
	{/snippet}
</DpTable>
