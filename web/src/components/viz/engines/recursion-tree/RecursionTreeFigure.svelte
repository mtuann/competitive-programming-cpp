<script lang="ts">
	/**
	 * One chosen step as a static figure (no client:* needed).
	 * MDX: <RecursionTreeFigure steps={fibSteps} at={-1} messages={fibMessages} lang="en" hideStack />
	 */
	import type { Lang, Messages, Step } from '../../kit/types';
	import Figure from '../../kit/stepper/Figure.svelte';
	import { legendFor, normaliseLegend, pickStep, stepCaption, type LegendItems, type StepAt } from '../../kit/stepper/figure';
	import RecursionTreeView from './RecursionTreeView.svelte';
	import { marksIn, type RecursionTreeState } from './recursion-tree';
	import { recursionLegend } from './labels';

	interface Props {
		steps?: Step<RecursionTreeState>[];
		/** A single hand-built state instead of steps. */
		state?: RecursionTreeState;
		/** Step index; negative counts from the end (-1 = last step), or 'last'. Default: the last step. */
		at?: StepAt;
		/** Same as `at` (the name the other engines' frames use); `at` wins when both are given. */
		step?: StepAt;
		messages?: Messages;
		lang?: Lang;
		caption?: string;
		legend?: LegendItems | false;
		hideStack?: boolean;
		nodeWidth?: number;
	}
	let { steps = [], state, at, step: stepAt, messages, lang = 'en', caption, legend, hideStack = false, nodeWidth }: Props = $props();

	const step = $derived(pickStep(steps, at ?? stepAt ?? -1));
	const shown = $derived(state ?? step?.state);
	const text = $derived(caption ?? stepCaption(step, lang, messages));
	const items = $derived(
		legend === false ? [] : legend ? normaliseLegend(legend, recursionLegend[lang]) : legendFor(shown ? marksIn(shown) : [], recursionLegend[lang]),
	);
</script>

{#if shown}
	<Figure {lang} legend={items} caption={text}>
		<RecursionTreeView state={shown} {lang} {hideStack} {nodeWidth} />
	</Figure>
{/if}
