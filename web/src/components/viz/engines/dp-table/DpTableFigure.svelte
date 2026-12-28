<script lang="ts">
	/**
	 * One chosen step as a static figure (no client:* needed): table + legend + the step's message.
	 * MDX: <DpTableFigure steps={lcsSteps} at={-1} messages={lcsMessages} lang="en" />
	 */
	import type { Lang, Messages, Step } from '../../kit/types';
	import Figure from '../../kit/stepper/Figure.svelte';
	import { legendFor, normaliseLegend, pickStep, stepCaption, type LegendItems, type StepAt } from '../../kit/stepper/figure';
	import DpTableView from './DpTableView.svelte';
	import { cellMarks, type DpTableState } from './dp-table';
	import { dpTableLegend } from './labels';

	interface Props {
		steps?: Step<DpTableState>[];
		/** A single hand-built state instead of steps. */
		state?: DpTableState;
		/** Step index; negative counts from the end (-1 = last step), or 'last'. Default: the last step. */
		at?: StepAt;
		/** Same as `at` (the name the other engines' frames use); `at` wins when both are given. */
		step?: StepAt;
		messages?: Messages;
		lang?: Lang;
		/** Replaces the step message under the figure. */
		caption?: string;
		legend?: LegendItems | false;
		cellWidth?: number;
	}

	let { steps = [], state, at, step: stepAt, messages, lang = 'en', caption, legend, cellWidth }: Props = $props();

	const step = $derived(pickStep(steps, at ?? stepAt ?? -1));
	const shown = $derived(state ?? step?.state);
	const text = $derived(caption ?? stepCaption(step, lang, messages));
	const items = $derived(
		legend === false
			? []
			: legend
				? normaliseLegend(legend, dpTableLegend[lang])
				: legendFor(shown ? Object.values(cellMarks(shown)) : [], dpTableLegend[lang]),
	);
</script>

{#if shown}
	<Figure {lang} legend={items} caption={text}>
		<DpTableView state={shown} {cellWidth} {lang} label={text} />
	</Figure>
{/if}
