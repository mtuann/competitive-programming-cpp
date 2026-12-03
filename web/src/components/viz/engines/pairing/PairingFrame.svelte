<script lang="ts" generics="I">
	/**
	 * pairing engine: one step as a static figure (no JavaScript). Use it in .mdx WITHOUT a client: directive:
	 *   <PairingFrame def={kuhnDef} step="last" lang="vi" />
	 */
	import Figure from '../../kit/stepper/Figure.svelte';
	import { pickStep, stepCaption, type StepAt } from '../../kit/stepper/figure';
	import { collect, type Lang } from '../../kit/types';
	import PairingStage from './PairingStage.svelte';
	import { tr, type PairingDef } from './types';

	interface Props {
		def: PairingDef<I>;
		lang?: Lang;
		/** Step index (0-based; negative counts from the end) or 'last'. */
		step?: StepAt;
		/** Another input than the example. */
		input?: I;
		/** Show the step's narration under the figure (default true). */
		caption?: boolean;
	}
	let { def, lang = 'en', step = 0, input, caption = true }: Props = $props();

	const steps = $derived(collect(def.run(input ?? def.example), 2000));
	const s = $derived(pickStep(steps, step));
</script>

{#if s}
	<Figure {lang} caption={caption ? stepCaption(s, lang, def.messages) : undefined}>
		<PairingStage state={s.state} legend={def.legend} {lang} sides={def.sides} title={def.title ? tr(def.title, lang) : undefined} leftLabel={def.leftLabel} rightLabel={def.rightLabel} />
	</Figure>
{/if}
