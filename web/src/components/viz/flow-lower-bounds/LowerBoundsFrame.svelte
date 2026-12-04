<script lang="ts">
	/** One step of the lower-bounds demo as a static figure (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import GraphDemoView from './GraphDemoView.svelte';
	import type { GraphFrame } from './graph-frame';
	import { lbDemo, type LbInput } from './lowerbounds';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: LbInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={lbDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: GraphFrame)}<GraphDemoView {frame} {lang} />{/snippet}
</DemoFigure>
