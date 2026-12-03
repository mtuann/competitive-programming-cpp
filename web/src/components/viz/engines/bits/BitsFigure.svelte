<script lang="ts">
	/**
	 * One chosen step (or a hand-built state) as a static figure, no client:* needed.
	 * MDX: <BitsFigure steps={sosSteps} at={5} messages={sosMessages} lang="en" />
	 *      <BitsFigure state={{ width: 4, rows: [{ label: 'x', value: 12 }, { label: 'x & −x', value: 4, result: true }] }} caption="…" />
	 */
	import type { Lang, Messages, Step } from '../../kit/types';
	import Figure from '../../kit/stepper/Figure.svelte';
	import { legendFor, normaliseLegend, pickStep, stepCaption, type LegendItems, type StepAt } from '../../kit/stepper/figure';
	import BitsView from './BitsView.svelte';
	import { marksIn, type BitsState } from './bits';
	import { bitsLegend } from './labels';

	interface Props {
		steps?: Step<BitsState>[];
		/** A single state instead of steps. */
		state?: BitsState;
		/** Step index; negative counts from the end (-1 = last step), or 'last'. Default: the last step. */
		at?: StepAt;
		/** Same as `at` (the name the other engines' frames use); `at` wins when both are given. */
		step?: StepAt;
		messages?: Messages;
		lang?: Lang;
		caption?: string;
		legend?: LegendItems | false;
	}
	let { steps = [], state, at, step: stepAt, messages, lang = 'en', caption, legend }: Props = $props();

	const step = $derived(pickStep(steps, at ?? stepAt ?? -1));
	const shown = $derived(state ?? step?.state);
	const text = $derived(caption ?? stepCaption(step, lang, messages));
	const items = $derived(
		legend === false ? [] : legend ? normaliseLegend(legend, bitsLegend[lang]) : legendFor(shown ? marksIn(shown) : [], bitsLegend[lang]),
	);
</script>

{#if shown}
	<Figure {lang} legend={items} caption={text}>
		<BitsView state={shown} {lang} label={text} />
	</Figure>
{/if}
