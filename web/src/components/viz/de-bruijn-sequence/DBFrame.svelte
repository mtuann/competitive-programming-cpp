<script lang="ts">
	/**
	 * One step of the de Bruijn run as a static figure (no client:* needed).
	 * MDX: <DBFrame n={3} step="last" lang="en" />
	 */
	import Figure from '../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption, type StepAt } from '../kit/stepper/figure';
	import { collect, type Lang } from '../kit/types';
	import DBView from './DBView.svelte';
	import { EXAMPLE_N, dbSteps, messages } from './debruijn';
	import { VIEW_TEXT } from './view';

	interface Props {
		n?: number;
		step?: StepAt;
		lang?: Lang;
		caption?: boolean;
	}
	let { n = EXAMPLE_N, step = 'last', lang = 'en', caption = true }: Props = $props();
	const steps = $derived(collect(dbSteps(n)));
	const st = $derived(pickStep(steps, step));
	const text = $derived(caption ? stepCaption(st, lang, messages) : undefined);
</script>

{#if st}
	<Figure {lang} legend={VIEW_TEXT[lang].legend} caption={text}>
		<DBView state={st.state} {lang} />
	</Figure>
{/if}
