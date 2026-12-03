<script lang="ts">
	/** Static figure of one step of the skip list demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import SkipView from './SkipView.svelte';
	import { skipDemo, type SkipFrame, type SkipInput } from './skiplist';

	let { lang = 'en', step = -1, input, bare = false, upd = true }: { lang?: Lang; step?: StepAt; input?: SkipInput; bare?: boolean; upd?: boolean } = $props();
</script>

<DemoFigure demo={skipDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: SkipFrame)}<SkipView {frame} {lang} {upd} />{/snippet}
</DemoFigure>
