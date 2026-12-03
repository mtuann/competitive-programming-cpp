<script lang="ts">
	/** Static figure of one step of the ODT demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import OdtView from './OdtView.svelte';
	import { odtDemo, type OdtFrame, type OdtInput } from './model';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: OdtInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={odtDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: OdtFrame)}<OdtView {frame} {lang} />{/snippet}
</DemoFigure>
