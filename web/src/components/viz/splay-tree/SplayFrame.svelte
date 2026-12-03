<script lang="ts">
	/** Static figure of one step of the splay demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import BstView from '../balanced-bsts/BstView.svelte';
	import { splayDemo, type SplayFrame, type SplayInput } from './splay';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: SplayInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={splayDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: SplayFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoFigure>
