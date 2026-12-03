<script lang="ts">
	/** Static figure of one step of the AVL demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import BstView from './BstView.svelte';
	import { avlDemo, type AvlFrame, type AvlInput } from './avl';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: AvlInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={avlDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: AvlFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoFigure>
