<script lang="ts">
	/**
	 * One step of the Cartesian tree build as a static figure (no client:* needed).
	 * MDX: <CTFrame step={F.pop4} lang="en" />
	 */
	import Figure from '../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption, type StepAt } from '../kit/stepper/figure';
	import { collect, type Lang } from '../kit/types';
	import CTView from './CTView.svelte';
	import { CT_EXAMPLE, ctBuild, ctMessages, viewText } from './cartesian-tree';

	interface Props {
		values?: number[];
		step?: StepAt;
		lang?: Lang;
		caption?: boolean;
	}
	let { values = CT_EXAMPLE, step = 'last', lang = 'en', caption = true }: Props = $props();
	const steps = $derived(collect(ctBuild(values)));
	const st = $derived(pickStep(steps, step));
	const text = $derived(caption ? stepCaption(st, lang, ctMessages) : undefined);
</script>

{#if st}
	<Figure {lang} legend={viewText[lang].legend} caption={text}>
		<CTView state={st.state} {lang} />
	</Figure>
{/if}
