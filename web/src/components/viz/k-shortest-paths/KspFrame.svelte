<script lang="ts">
	/** One step of the k-shortest-walks demo as a static figure (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import GraphDemoView from '../flow-lower-bounds/GraphDemoView.svelte';
	import type { GraphFrame } from '../flow-lower-bounds/graph-frame';
	import { kspDemo, type KspInput } from './ksp';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: KspInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={kspDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: GraphFrame)}<GraphDemoView {frame} {lang} />{/snippet}
</DemoFigure>
