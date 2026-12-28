<script lang="ts">
	/** Gallery demo for the recursion-tree engine: fib (with / without memo), subset sum with pruning, merge sort. */
	import { collect, type Lang } from '../../kit/types';
	import { playerLabels } from '../../kit/labels';
	import FieldError from '../../kit/FieldError.svelte';
	import RecursionTree from './RecursionTree.svelte';
	import {
		FIB_CODE,
		FIB_MEMO_CODE,
		fib,
		fibMessages,
		MERGE_CODE,
		MERGE_EXAMPLE,
		mergeMessages,
		mergeSort,
		SUBSET_CODE,
		SUBSET_EXAMPLE,
		subsetMessages,
		subsetSum,
	} from './demos';

	type Demo = 'fib' | 'subsets' | 'merge-sort';
	let { demo = 'fib', lang = 'en', memo: memoInit = false, hashKey }: { demo?: Demo; lang?: Lang; memo?: boolean; hashKey?: string } = $props();
	const uid = $props.id();

	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			fib: { hint: 'n (0–6)', err: 'n must be an integer from 0 to 6.' },
			subsets: { hint: 'weights, then K (e.g. 3 1 4 2 ; 5)', err: '1–4 weights in 1..9 and K in 0..20.' },
			'merge-sort': { hint: 'up to 8 digits (e.g. 5 2 4 1 6 3)', err: '1–8 numbers, each 0..9.' },
			memo: 'with memo',
			legendDone: { fib: '', subsets: 'subset found (sum = K)', 'merge-sort': 'sorted and returned' },
			finished: 'finished, nothing found',
		},
		vi: {
			fib: { hint: 'n (0–6)', err: 'n phải là số nguyên từ 0 đến 6.' },
			subsets: { hint: 'các khối lượng, rồi K (ví dụ 3 1 4 2 ; 5)', err: '1–4 khối lượng trong 1..9 và K trong 0..20.' },
			'merge-sort': { hint: 'tối đa 8 chữ số (ví dụ 5 2 4 1 6 3)', err: '1–8 số, mỗi số trong 0..9.' },
			memo: 'có memo',
			legendDone: { fib: '', subsets: 'tìm được tập con (tổng = K)', 'merge-sort': 'đã sắp xếp và trả về' },
			finished: 'đã xong, không tìm thấy gì',
		},
	};
	const text = $derived(T[lang]);
	const EXAMPLES: Record<Demo, string> = {
		fib: '5',
		subsets: `${SUBSET_EXAMPLE.w.join(' ')} ; ${SUBSET_EXAMPLE.K}`,
		'merge-sort': MERGE_EXAMPLE.join(' '),
	};

	// svelte-ignore state_referenced_locally
	let raw = $state(EXAMPLES[demo]);
	// svelte-ignore state_referenced_locally
	let input = $state(EXAMPLES[demo]);
	// svelte-ignore state_referenced_locally
	let memo = $state(memoInit);
	let error = $state(false);

	const ints = (s: string) => s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
	function parse(s: string) {
		if (demo === 'fib') {
			const n = Number(s.trim());
			return Number.isInteger(n) && n >= 0 && n <= 6 ? () => collect(fib(n, memo)) : null;
		}
		if (demo === 'subsets') {
			const [left, right] = s.split(';');
			if (right === undefined) return null;
			const w = ints(left);
			const K = Number(right.trim());
			if (w.length < 1 || w.length > 4 || w.some((x) => !Number.isInteger(x) || x < 1 || x > 9)) return null;
			return Number.isInteger(K) && K >= 0 && K <= 20 ? () => collect(subsetSum(w, K)) : null;
		}
		const a = ints(s);
		if (a.length < 1 || a.length > 8 || a.some((x) => !Number.isInteger(x) || x < 0 || x > 9)) return null;
		return () => collect(mergeSort(a));
	}
	const steps = $derived((parse(input) ?? parse(EXAMPLES[demo])!)());
	const code = $derived(demo === 'fib' ? (memo ? FIB_MEMO_CODE : FIB_CODE) : demo === 'subsets' ? SUBSET_CODE : MERGE_CODE);
	const messages = $derived(demo === 'fib' ? fibMessages : demo === 'subsets' ? subsetMessages : mergeMessages);
	const legend = $derived(
		demo === 'subsets'
			? (['active', 'visited', { mark: 'done', label: text.legendDone.subsets }, 'bad'] as const)
			: demo === 'merge-sort'
				? (['active', 'visited', { mark: 'done', label: text.legendDone['merge-sort'] }] as const)
				: undefined,
	);

	function apply(s = raw) {
		error = parse(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const r = (k: number) => Math.floor(Math.random() * k);
		if (demo === 'fib') apply(String(3 + r(4)));
		else if (demo === 'subsets') {
			const w = Array.from({ length: 3 + r(2) }, () => 1 + r(5));
			apply(`${w.join(' ')} ; ${3 + r(5)}`);
		} else apply(Array.from({ length: 4 + r(5) }, () => r(10)).join(' '));
	}
	function onhashinput(s: string) {
		const [body, flag] = s.split('|');
		if (demo === 'fib') memo = flag === 'm';
		apply(body);
	}
</script>

<RecursionTree
	{steps}
	{code}
	{messages}
	{lang}
	legend={legend ? [...legend] : undefined}
	hashKey={hashKey ?? (demo === 'fib' && memoInit ? 'rec-fib-memo' : `rec-${demo}`)}
	hashInput={demo === 'fib' ? `${input}|${memo ? 'm' : ''}` : input}
	{onhashinput}
>
	{#snippet controls()}
		<label class="cpv-field" class:narrow={demo === 'fib'} class:grow={demo !== 'fib'}>
			<span>{labels.input} ({text[demo].hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			{#if demo === 'fib'}
				<button type="button" aria-pressed={memo} onclick={() => (memo = !memo)}>{text.memo}</button>
			{/if}
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			<button type="button" onclick={() => apply(EXAMPLES[demo])}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text[demo].err}</FieldError>{/if}
	{/snippet}
</RecursionTree>
