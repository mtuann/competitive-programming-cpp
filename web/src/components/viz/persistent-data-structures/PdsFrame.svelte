<script lang="ts">
	/** Static figure of one step of the persistent segment tree demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import PdsView from './PdsView.svelte';
	import { pdsDemo, type PdsFrame, type PdsInput } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: PdsInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={pdsDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: PdsFrame)}<PdsView {frame} {lang} />{/snippet}
</DemoFigure>
