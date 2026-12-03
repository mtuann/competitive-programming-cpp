<script lang="ts">
	/**
	 * One Burnside step as a static figure (no client:* needed).
	 * MDX: <BurnsideFrame step={3} lang="en" />
	 */
	import Figure from '../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption, type StepAt } from '../kit/stepper/figure';
	import { collect, type Lang } from '../kit/types';
	import NecklaceView from './NecklaceView.svelte';
	import { EXAMPLE, VIEW_TEXT, burnsideSteps, messages, type NecklaceInput } from './burnside';

	interface Props {
		input?: NecklaceInput;
		step?: StepAt;
		lang?: Lang;
		caption?: boolean;
	}
	let { input = EXAMPLE, step = 'last', lang = 'en', caption = true }: Props = $props();
	const steps = $derived(collect(burnsideSteps(input)));
	const st = $derived(pickStep(steps, step));
	const text = $derived(caption ? stepCaption(st, lang, messages) : undefined);
</script>

{#if st}
	<Figure {lang} legend={VIEW_TEXT[lang].legend} caption={text}>
		<NecklaceView state={st.state} {lang} />
	</Figure>
{/if}
