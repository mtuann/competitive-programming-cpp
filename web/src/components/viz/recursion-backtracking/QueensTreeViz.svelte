<script lang="ts">
	/** Recursion tree of the n-queens search (recursion-tree engine). MDX: <QueensTreeViz client:visible lang="en" />. */
	import FieldError from '../kit/FieldError.svelte';
	import RecursionTree from '../engines/recursion-tree/RecursionTree.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { QUEENS_CODE, queensLegend, queensMessages, queensTree } from './queens-tree';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { hint: 'board size n (1–5)', err: 'n must be an integer from 1 to 5.' },
		vi: { hint: 'kích thước bàn n (1–5)', err: 'n phải là số nguyên từ 1 đến 5.' },
	};
	let raw = $state('4');
	let n = $state(4);
	let error = $state(false);
	const steps = $derived(collect(queensTree(n, lang)));

	function apply(s = raw) {
		const v = Number(s.trim());
		error = !(Number.isInteger(v) && v >= 1 && v <= 5);
		if (!error) {
			n = v;
			raw = String(v);
		}
	}
</script>

<RecursionTree {steps} code={QUEENS_CODE} messages={queensMessages} {lang} legend={queensLegend[lang]} hashKey="queens-tree" hashInput={String(n)} onhashinput={(s) => apply(s)}>
	{#snippet controls()}
		<label class="cpv-field narrow">
			<span>{T[lang].hint}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} inputmode="numeric" onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={() => apply('4')}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{T[lang].err}</FieldError>{/if}
	{/snippet}
</RecursionTree>
