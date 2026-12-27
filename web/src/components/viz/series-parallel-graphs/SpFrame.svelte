<script lang="ts">
	/** Static figure of one step of the series-parallel demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import SpView from './SpView.svelte';
	import { spDemo, type SpFrame, type SpInput } from './sp';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: SpInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={spDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: SpFrame)}<SpView {frame} {lang} />{/snippet}
</DemoFigure>
