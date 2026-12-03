<script lang="ts">
	/** Static figure of one step of the Mo's algorithm demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import MoView from './MoView.svelte';
	import { moDemo, type MoFrame, type MoInput } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: MoInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={moDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: MoFrame)}<MoView {frame} {lang} />{/snippet}
</DemoFigure>
