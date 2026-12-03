<script lang="ts">
	/**
	 * One Havel-Hakimi step as a static figure (no client:* needed).
	 * MDX: <HHFrame degrees={[4, 3, 3, 3, 2, 2, 1]} step="last" lang="en" />
	 */
	import Figure from '../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption, type StepAt } from '../kit/stepper/figure';
	import { collect, type Lang } from '../kit/types';
	import HHView from './HHView.svelte';
	import { EXAMPLE, hhSteps, messages, type PartnerRule } from './havel-hakimi';
	import { VIEW_TEXT } from './view';

	interface Props {
		degrees?: number[];
		rule?: PartnerRule;
		step?: StepAt;
		lang?: Lang;
		caption?: boolean;
	}
	let { degrees = EXAMPLE, rule = 'largest', step = 'last', lang = 'en', caption = true }: Props = $props();
	const steps = $derived(collect(hhSteps(degrees, rule)));
	const st = $derived(pickStep(steps, step));
	const text = $derived(caption ? stepCaption(st, lang, messages) : undefined);
</script>

{#if st}
	<Figure {lang} legend={VIEW_TEXT[lang].legend} caption={text}>
		<HHView state={st.state} {lang} />
	</Figure>
{/if}
