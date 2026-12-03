<script lang="ts">
	/** One step of the digit DP run as a static figure (no client: needed). `at`: index, negative from the end, or 'last'. */
	import Figure from '../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption, type StepAt } from '../kit/stepper/figure';
	import type { Lang, Step } from '../kit/types';
	import DigitDpView from './DigitDpView.svelte';
	import { messages, type DigitDpState, type Rule } from './digit-dp';

	let {
		steps,
		at = 'last',
		lang = 'en',
		rule = 'adj',
		caption,
	}: { steps: Step<DigitDpState>[]; at?: StepAt; lang?: Lang; rule?: Rule; caption?: string } = $props();
	const step = $derived(pickStep(steps, at)!);
	const text = $derived(caption ?? stepCaption(step, lang, messages));
</script>

<Figure {lang} caption={text}>
	<DigitDpView s={step.state} {lang} {rule} />
</Figure>
