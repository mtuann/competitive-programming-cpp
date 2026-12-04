<script lang="ts">
	/** Static figure of one step of the link-cut demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import LctView from './LctView.svelte';
	import { lctDemo, type LctFrame, type LctInput } from './lct';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: LctInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={lctDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: LctFrame)}<LctView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoFigure>
