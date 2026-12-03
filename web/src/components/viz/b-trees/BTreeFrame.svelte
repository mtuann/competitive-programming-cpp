<script lang="ts">
	/** Static figure of one step of the B-tree demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import BTreeView from './BTreeView.svelte';
	import { btreeDemo, type BTreeFrame, type BTreeInput } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: BTreeInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={btreeDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: BTreeFrame)}<BTreeView {frame} {lang} />{/snippet}
</DemoFigure>
