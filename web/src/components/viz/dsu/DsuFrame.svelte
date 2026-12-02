<script lang="ts">
	/** Static figure of one step of the DSU demo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { Lang } from '../kit/types';
	import DsuView from './DsuView.svelte';
	import { dsuDemo, type DsuFrame, type DsuInput } from './dsu';

	let { lang = 'en', step = -1, input, bare = false, showOps = false }: { lang?: Lang; step?: number; input?: DsuInput; bare?: boolean; showOps?: boolean } = $props();
</script>

<DemoFigure demo={dsuDemo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: DsuFrame)}<DsuView {frame} {lang} {showOps} />{/snippet}
</DemoFigure>
