<script lang="ts">
	/**
	 * One chosen step (or a hand-built state) as a static figure, no client:* needed.
	 * MDX: <BitsFigure steps={sosSteps} at={5} messages={sosMessages} lang="en" />
	 *      <BitsFigure state={{ width: 4, rows: [{ label: 'x', value: 12 }, { label: 'x & −x', value: 4, result: true }] }} caption="…" />
	 */
	import type { Lang, Messages, Step } from '../../kit/types';
	import Figure from '../../kit/stepper/Figure.svelte';
	import { legendFor, normaliseLegend, pickStep, stepCaption, type LegendItems } from '../../kit/stepper/figure';
	import BitsView from './BitsView.svelte';
	import { marksIn, type BitsState } from './bits';
	import { bitsLegend } from './labels';

	interface Props {
		steps?: Step<BitsState>[];
		/** A single state instead of steps. */
		state?: BitsState;
		at?: number;
		messages?: Messages;
		lang?: Lang;
		caption?: string;
		legend?: LegendItems | false;
	}
	let { steps = [], state, at = -1, messages, lang = 'en', caption, legend }: Props = $props();

	const step = $derived(pickStep(steps, at));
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
