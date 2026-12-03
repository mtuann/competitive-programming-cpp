<script lang="ts">
	/** Static figure of one step of the leftist heap demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import LeftistView from './LeftistView.svelte';
	import { leftistDemo, type HeapFrame, type HeapInput } from './leftist';

	let { lang = 'en', step = -1, input, bare = false, stack = true }: { lang?: Lang; step?: StepAt; input?: HeapInput; bare?: boolean; stack?: boolean } = $props();
</script>

<DemoFigure demo={leftistDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: HeapFrame)}<LeftistView {frame} {lang} {stack} />{/snippet}
</DemoFigure>
