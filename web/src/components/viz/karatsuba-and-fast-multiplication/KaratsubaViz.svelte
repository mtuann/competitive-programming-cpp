<script lang="ts">
	/** Karatsuba call tree (recursion-tree engine), kara_rec with cutoff 1. MDX: <KaratsubaViz client:visible lang="en" />. */
	import FieldError from '../kit/FieldError.svelte';
	import RecursionTree from '../engines/recursion-tree/RecursionTree.svelte';
	import { playerLabels } from '../kit/labels';
	import { collect, type Lang } from '../kit/types';
	import { CODE, EXAMPLE, karaSteps, legend, messages, parseInput } from './karatsuba';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const uid = $props.id();
	const labels = $derived(playerLabels[lang]);
	const T = {
		en: { hint: 'two numbers, 1–4 digits each (a b)', err: 'Type two non-negative integers of 1 to 4 digits, e.g. 1234 5678.' },
		vi: { hint: 'hai số, mỗi số 1–4 chữ số (a b)', err: 'Hãy nhập hai số nguyên không âm có 1 đến 4 chữ số, ví dụ 1234 5678.' },
	};
	const EX = `${EXAMPLE.a} ${EXAMPLE.b}`;
	let raw = $state(EX);
	let input = $state({ ...EXAMPLE });
	let error = $state(false);
	const steps = $derived(collect(karaSteps(input.a, input.b)));

	function apply(s = raw) {
		const p = parseInput(s.replace('-', ' '));
		error = !p;
		if (p) {
			input = p;
			raw = `${p.a} ${p.b}`;
		}
	}
	function random() {
		const r = () => String(Math.floor(Math.random() * 9000) + 1000);
		apply(`${r()} ${r()}`);
	}
</script>

<RecursionTree {steps} code={CODE} {messages} {lang} legend={legend[lang]} hashKey="karatsuba" hashInput={`${input.a}-${input.b}`} onhashinput={(s) => apply(s)} nodeWidth={82}>
	{#snippet controls()}
		<label class="cpv-field">
			<span>{T[lang].hint}</span>
			<input type="text" bind:value={raw} aria-invalid={error} aria-describedby={error ? `${uid}-error` : undefined} onkeydown={(e) => e.key === 'Enter' && apply()} />
		</label>
		<div class="cpv-buttons">
			<button type="button" onclick={() => apply()}>{labels.apply}</button>
			<button type="button" onclick={random}>{labels.random}</button>
			<button type="button" onclick={() => apply(EX)}>{labels.example}</button>
		</div>
		{#if error}<FieldError id={`${uid}-error`}>{T[lang].err}</FieldError>{/if}
	{/snippet}
</RecursionTree>
