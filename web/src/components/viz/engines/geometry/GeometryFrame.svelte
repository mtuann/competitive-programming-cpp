<script lang="ts" generics="I">
	/** Static figure of one step (no JS): use WITHOUT `client:` in MDX. */
	import type { Lang } from '../../kit/types';
	import DemoFigure from '../../kit/stepper/DemoFigure.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import type { StepAt } from '../../kit/stepper/figure';
	import GeometryView from './GeometryView.svelte';
	import type { GeoFrame } from './types';

	let { demo, lang = 'en', step = -1, input, bare = false }: { demo: EngineDemo<I, GeoFrame>; lang?: Lang; step?: StepAt; input?: I; bare?: boolean } = $props();
</script>

<DemoFigure {demo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: GeoFrame)}<GeometryView {frame} {lang} />{/snippet}
</DemoFigure>
