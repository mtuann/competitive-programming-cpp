<script lang="ts">
	/**
	 * The jump table of a functional graph and one k-th successor query (dp-table engine).
	 * Input: next[1..n] (n <= 8, vertices 1..n), then "; x k" with k <= 15. MDX: <JumpTableViz client:visible lang="en" />.
	 */
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { EXAMPLE_NEXT, EXAMPLE_QUERY, JUMPS_CODE, VIZ_MAX_K, fromList, jumpMessages, jumpSteps } from './functional-graphs';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const T = {
		en: {
			hint: 'next[1..n], then ; x k (e.g. 2 3 4 5 6 7 3 2 ; 8 11)',
			err: '2–8 successors, each a vertex 1..n, then a start x in 1..n and k in 0..15.',
			note: 'Rows: level j (a jump of 2^j steps); columns: vertex v. Each cell reads two cells of the row above.',
		},
		vi: {
			hint: 'next[1..n], rồi ; x k (ví dụ 2 3 4 5 6 7 3 2 ; 8 11)',
			err: '2–8 đỉnh kế, mỗi đỉnh trong 1..n, rồi đỉnh xuất phát x trong 1..n và k trong 0..15.',
			note: 'Hàng: mức j (một bước nhảy dài 2^j); cột: đỉnh v. Mỗi ô đọc hai ô của hàng ngay trên.',
		},
	};
	const text = $derived(T[lang]);
	const labels = $derived(playerLabels[lang]);
	const EXAMPLE = `${EXAMPLE_NEXT.slice(1).join(' ')} ; ${EXAMPLE_QUERY.x} ${EXAMPLE_QUERY.k}`;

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
		if (next.some((v) => !Number.isInteger(v) || v < 1 || v > n)) return null;
		const [x, k] = q;
		if (!Number.isInteger(x) || x < 1 || x > n || !Number.isInteger(k) || k < 0 || k > VIZ_MAX_K) return null;
		return { next: fromList(next), x, k };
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
		const next = Array.from({ length: n }, () => 1 + r(n));
		apply(`${next.join(' ')} ; ${1 + r(n)} ${1 + r(VIZ_MAX_K)}`);
	}
</script>

<DpTable {steps} code={JUMPS_CODE} messages={jumpMessages} {lang} hashKey="fg-jumps" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</DpTable>
