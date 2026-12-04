<script lang="ts">
	/** Static figure of one step of the interval-tree demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import BstView from '../balanced-bsts/BstView.svelte';
	import { itDemo, type ItFrame, type ItInput } from './itree';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: ItInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={itDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: ItFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} radius={22} />{/snippet}
</DemoFigure>
