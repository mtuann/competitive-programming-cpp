<script lang="ts">
	/** Static figure of one step of the Euler tour tree demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import EttView from './EttView.svelte';
	import { ettDemo, type EttFrame, type EttInput } from './ett';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: EttInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={ettDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: EttFrame)}<EttView tree={frame.tree} treeTitle={frame.treeTitle} treeCaption={frame.treeCaption} strips={frame.strips} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoFigure>
