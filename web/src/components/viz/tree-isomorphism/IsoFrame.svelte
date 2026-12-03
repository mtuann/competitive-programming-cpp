<script lang="ts">
	/** Static figure of one step of the tree-isomorphism demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import IsoView from './IsoView.svelte';
	import { isoDemo, type IsoFrame, type IsoInput } from './ahu';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: IsoInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={isoDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: IsoFrame)}<IsoView {frame} {lang} />{/snippet}
</DemoFigure>
