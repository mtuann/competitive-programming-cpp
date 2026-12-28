<script lang="ts">
	/**
	 * Recursion tree of T(n) = a T(n/b) + f(n) (recursion-tree engine), running the page's solve() skeleton.
	 * MDX: <RecurrenceTreeViz client:visible lang="en" />. Opens on merge sort, n = 16.
	 */
	import { collect, type Lang } from '../kit/types';
	import { playerLabels } from '../kit/labels';
	import FieldError from '../kit/FieldError.svelte';
	import RecursionTree from '../engines/recursion-tree/RecursionTree.svelte';
	import { PRESETS, TREE_CODE, TREE_EXAMPLE, parseTree, treeMessages, treeSteps } from './recurrences';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: {
			hint: 'a b f n, e.g. 2 2 n 16; f is 1, n or n2; n a power of b; at most 16 leaves',
			err: 'Use 1 ≤ a ≤ 4, 2 ≤ b ≤ 4, f = 1, n or n2, n ≤ 64 a power of b, and a^(levels) ≤ 16 leaves.',
			presets: { merge: 'merge sort', binary: 'binary search', leaves: '4T(n/2)+n', karatsuba: 'Karatsuba', root: '2T(n/2)+n²' },
			done: 'finished call (below: its own work)',
		},
		vi: {
			hint: 'a b f n, ví dụ 2 2 n 16; f là 1, n hoặc n2; n là lũy thừa của b; tối đa 16 lá',
			err: 'Cần 1 ≤ a ≤ 4, 2 ≤ b ≤ 4, f = 1, n hoặc n2, n ≤ 64 là lũy thừa của b, và số lá a^(số tầng) ≤ 16.',
			presets: { merge: 'sắp xếp trộn', binary: 'tìm kiếm nhị phân', leaves: '4T(n/2)+n', karatsuba: 'Karatsuba', root: '2T(n/2)+n²' },
			done: 'lời gọi đã xong (bên dưới: công việc riêng)',
		},
	};
	const text = $derived(T[lang]);

	let raw = $state(TREE_EXAMPLE);
	let input = $state(TREE_EXAMPLE);
	let error = $state(false);
	const steps = $derived(collect(treeSteps(parseTree(input) ?? parseTree(TREE_EXAMPLE)!)));

	function apply(s = raw) {
		error = parseTree(s) === null;
		if (!error) {
			input = s;
			raw = s;
		}
	}
	function randomize() {
		const valid: string[] = [];
		for (const a of [1, 2, 3, 4])
			for (const b of [2, 3, 4])
				for (const f of ['1', 'n', 'n2'])
					for (let n = b; n <= 64; n *= b) if (parseTree(`${a} ${b} ${f} ${n}`)) valid.push(`${a} ${b} ${f} ${n}`);
		apply(valid[Math.floor(Math.random() * valid.length)]);
	}
</script>

<RecursionTree
	{steps}
	code={TREE_CODE}
	messages={treeMessages}
	{lang}
	legend={['active', 'visited', { mark: 'done', label: text.done }]}
	hashKey="rec-tree"
	hashInput={input}
	onhashinput={(s) => apply(s)}
>
	{#snippet controls()}
		<label class="cpv-field grow">
			<span>{labels.input} ({text.hint})</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={randomize}>{labels.random}</button>
			{#each PRESETS as p (p.id)}
				<button type="button" aria-pressed={input === p.input} onclick={() => apply(p.input)}>{text.presets[p.id as keyof typeof text.presets]}</button>
			{/each}
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{text.err}</FieldError>{/if}
	{/snippet}
</RecursionTree>
