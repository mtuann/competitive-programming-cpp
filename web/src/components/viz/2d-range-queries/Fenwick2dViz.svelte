<script lang="ts">
	/** Interactive 2D Fenwick tree on a small Forest Queries II input: build, toggles and rectangle questions. */
	import FieldError from '../kit/FieldError.svelte';
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import Legend from '../kit/Legend.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import Fenwick2dView from './Fenwick2dView.svelte';
	import { CODE, EXAMPLE_OPS_TEXT, EXAMPLE_TEXT, forestQueries, MAX_N, MAX_OPS, messages, parseForest, type F2State } from './fenwick2d';
	import { VIEW_TEXT } from './view';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			grid: `grid rows of . and *, separated by spaces (square, up to ${MAX_N} × ${MAX_N})`,
			ops: `up to ${MAX_OPS} operations "1 r c" (toggle) or "2 r1 c1 r2 c2" (count), separated by ;`,
			err: `The grid must be square (1 to ${MAX_N} rows of . and *); operations need indices inside the grid with r1 <= r2, c1 <= c2.`,
		},
		vi: {
			grid: `các hàng của lưới gồm . và *, cách nhau bởi dấu cách (vuông, tối đa ${MAX_N} × ${MAX_N})`,
			ops: `tối đa ${MAX_OPS} thao tác "1 r c" (đổi trạng thái) hoặc "2 r1 c1 r2 c2" (đếm), cách nhau bởi ;`,
			err: `Lưới phải vuông (1 đến ${MAX_N} hàng gồm . và *); chỉ số của thao tác phải nằm trong lưới, r1 <= r2, c1 <= c2.`,
		},
	};
	const text = $derived(T[lang]);

	let gridRaw = $state(EXAMPLE_TEXT);
	let opsRaw = $state(EXAMPLE_OPS_TEXT);
	let grid = $state(EXAMPLE_TEXT);
	let ops = $state(EXAMPLE_OPS_TEXT);
	let error = $state(false);

	const steps = $derived(collect(forestQueries(parseForest(grid, ops) ?? parseForest(EXAMPLE_TEXT, EXAMPLE_OPS_TEXT)!)));

	function apply(g = gridRaw, o = opsRaw) {
		error = parseForest(g, o) === null;
		if (error) return;
		grid = gridRaw = g;
		ops = opsRaw = o;
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		const n = 3 + r(MAX_N - 2);
		const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => (r(2) ? '*' : '.')).join(''));
		const ask = () => {
			const a = [1 + r(n), 1 + r(n)].sort((p, q) => p - q);
			const b = [1 + r(n), 1 + r(n)].sort((p, q) => p - q);
			return `2 ${a[0]} ${b[0]} ${a[1]} ${b[1]}`;
		};
		apply(rows.join(' '), [ask(), `1 ${1 + r(n)} ${1 + r(n)}`, ask()].join('; '));
	}
</script>

<StepPlayer
	{steps}
	code={CODE}
	{messages}
	{lang}
	hashKey="fenwick2d"
	hashInput={[grid, ops]}
	onhashinput={(_, parts) => parts && parts.length >= 2 && apply(parts[0], parts[1])}
>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input}: {text.grid}</span>
			<input type="text" bind:value={gridRaw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<label class="cpv-field grow">
			<span>{text.ops}</span>
			<input type="text" bind:value={opsRaw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLE_TEXT, EXAMPLE_OPS_TEXT)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
	{#snippet visual(s: F2State)}
		<div class="cpv-stack">
			<Fenwick2dView state={s} {lang} />
			<Legend {lang} items={VIEW_TEXT[lang].legend} />
		</div>
	{/snippet}
</StepPlayer>
