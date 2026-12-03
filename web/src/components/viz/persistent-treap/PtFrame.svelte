<script lang="ts">
	/** Static figure of one step of the persistent treap demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import BstView from '../balanced-bsts/BstView.svelte';
	import { ptreapDemo, type PtFrame, type PtInput } from './ptreap';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: PtInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={ptreapDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: PtFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoFigure>
