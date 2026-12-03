<script lang="ts">
	/** Static figure of one step of the dynamic-connectivity demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import DcView from './DcView.svelte';
	import { dcDemo, type DcFrame, type DcInput } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: DcInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={dcDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: DcFrame)}<DcView {frame} {lang} />{/snippet}
</DemoFigure>
