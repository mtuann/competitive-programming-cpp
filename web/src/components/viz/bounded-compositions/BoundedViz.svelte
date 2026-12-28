<script lang="ts">
	/** Visualizer of the Bounded Compositions page: count_bounds_dp row by row, each cell a window sum of the row above. */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import DpTable from '../engines/dp-table/DpTable.svelte';
	import { CODE, EXAMPLE, LIMITS, boundedSteps, messages, parseInput } from './compositions';
	import { legendOf } from './figures';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: `"n lo hi S" with n ≤ ${LIMITS.nMax}, 0 ≤ lo ≤ hi ≤ ${LIMITS.hiMax}, S ≤ ${LIMITS.sMax}`,
			err: `Give four whole numbers "n lo hi S": 1 ≤ n ≤ ${LIMITS.nMax}, 0 ≤ lo ≤ hi ≤ ${LIMITS.hiMax}, 0 ≤ S ≤ ${LIMITS.sMax}.`,
			note: 'Row i lists, for every sum s, how many ways the first i slots reach s (each slot takes lo..hi). Cell (i, s) adds the cells s − hi .. s − lo of row i − 1; the template gets that window from prefix sums in O(1).',
		},
		vi: {
			hint: `"n lo hi S" với n ≤ ${LIMITS.nMax}, 0 ≤ lo ≤ hi ≤ ${LIMITS.hiMax}, S ≤ ${LIMITS.sMax}`,
			err: `Bạn cần nhập bốn số nguyên "n lo hi S": 1 ≤ n ≤ ${LIMITS.nMax}, 0 ≤ lo ≤ hi ≤ ${LIMITS.hiMax}, 0 ≤ S ≤ ${LIMITS.sMax}.`,
			note: 'Hàng i cho biết, với mỗi tổng s, có bao nhiêu cách để i ô đầu đạt tổng s (mỗi ô nhận lo..hi). Ô (i, s) cộng các ô s − hi .. s − lo của hàng i − 1; template lấy cửa sổ đó từ tổng tiền tố trong O(1).',
		},
	};
	const text = $derived(T[lang]);
	const show = (c: typeof EXAMPLE) => `${c.n} ${c.lo} ${c.hi} ${c.S}`;
	const EX = show(EXAMPLE);

	let raw = $state(EX);
	let input = $state(EX);
	let error = $state(false);
	const steps = $derived(collect(boundedSteps(parseInput(input) ?? EXAMPLE)));

	function apply(s = raw) {
		error = parseInput(s) === null;
		if (!error) {
			input = s.trim();
			raw = s.trim();
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 2 + r(LIMITS.nMax - 1);
		const lo = r(2);
		const hi = lo + 1 + r(LIMITS.hiMax - lo);
		const S = Math.min(LIMITS.sMax, n * lo + r(n * (hi - lo) + 2));
		apply(`${n} ${lo} ${hi} ${S}`);
	}
</script>

<DpTable {steps} legend={legendOf(steps.map((s) => s.state), lang)} code={CODE} {messages} {lang} hashKey="bounded" hashInput={input} onhashinput={(s) => apply(s)} note={text.note}>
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
