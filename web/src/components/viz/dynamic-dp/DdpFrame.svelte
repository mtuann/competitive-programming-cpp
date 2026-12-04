<script lang="ts">
	/** Static figure of one step of the dynamic DP demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import DdpView from './DdpView.svelte';
	import { ddpDemo, type DdpFrame, type DdpInput } from './ddp';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: DdpInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={ddpDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: DdpFrame)}<DdpView {frame} {lang} />{/snippet}
</DemoFigure>
