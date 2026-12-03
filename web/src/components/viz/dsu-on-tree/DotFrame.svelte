<script lang="ts">
	/** Static figure of one step of a DSU-on-tree demo (no JS): use WITHOUT `client:` in MDX. kind = 'stl' (merge) or 'sack'. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import DotView from './DotView.svelte';
	import { sackDemo, stlDemo, type DotFrame, type DotInput } from './model';

	let { lang = 'en', kind = 'stl', step = -1, input, bare = false }: { lang?: Lang; kind?: 'stl' | 'sack'; step?: StepAt; input?: DotInput; bare?: boolean } = $props();
	const demo = $derived(kind === 'sack' ? sackDemo : stlDemo);
</script>

<DemoFigure {demo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: DotFrame)}<DotView {frame} {lang} />{/snippet}
</DemoFigure>
