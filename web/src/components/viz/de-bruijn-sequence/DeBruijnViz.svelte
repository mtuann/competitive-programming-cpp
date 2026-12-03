<script lang="ts">
	/** Interactive de Bruijn construction: the template's build_binary_de_bruijn() loop, n = 2, 3 or 4. */
	import StepPlayer from '../kit/stepper/StepPlayer.svelte';
	import Legend from '../kit/Legend.svelte';
	import { collect, type Lang } from '../kit/types';
	import DBView from './DBView.svelte';
	import { CODE, EXAMPLE_N, N_CHOICES, dbSteps, messages, type DBState } from './debruijn';
	import { VIEW_TEXT } from './view';

	let { lang = 'en' }: { lang?: Lang } = $props();
	const text = $derived(VIEW_TEXT[lang]);
	let n = $state<number>(EXAMPLE_N);
	const steps = $derived(collect(dbSteps(n)));
	function apply(t: string) {
		const v = Number(t);
		if ((N_CHOICES as readonly number[]).includes(v)) n = v;
	}
</script>

<StepPlayer {steps} code={CODE} {messages} {lang} hashKey="db" hashInput={String(n)} onhashinput={(t) => apply(t)}>
	{#snippet controls()}
		<div class="cpv-buttons" role="group" aria-label={text.n}>
			<span>{text.n}:</span>
			{#each N_CHOICES as c (c)}
				<button type="button" aria-pressed={n === c} onclick={() => (n = c)}>n = {c}</button>
			{/each}
		</div>
	{/snippet}
	{#snippet visual(s: DBState)}
		<div class="cpv-stack">
			<DBView state={s} {lang} />
			<Legend {lang} items={text.legend} />
		</div>
	{/snippet}
</StepPlayer>
