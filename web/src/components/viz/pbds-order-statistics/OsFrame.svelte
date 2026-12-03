<script lang="ts">
	/** Static figure of one step of osDemo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { StepAt } from '../kit/stepper/figure';
	import type { Lang } from '../kit/types';
	import OsFrameView from './OsFrameView.svelte';
	import { osDemo, type OsFrame, type OsInput } from './os-tree';

	let { lang = 'en', step = -1, input, bare = false }: { lang?: Lang; step?: StepAt; input?: OsInput; bare?: boolean } = $props();
</script>

<DemoFigure demo={osDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: OsFrame)}<OsFrameView {frame} {lang} />{/snippet}
</DemoFigure>
