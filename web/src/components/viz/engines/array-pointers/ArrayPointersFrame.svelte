<script lang="ts" generics="I">
	/** Static figure of one step (no JS): use WITHOUT `client:` in MDX. */
	import type { Lang } from '../../kit/types';
	import DemoFigure from '../../kit/stepper/DemoFigure.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import ArrayPointersView from './ArrayPointersView.svelte';
	import type { ApFrame } from './types';

	let { demo, lang = 'en', step = -1, input, bare = false }: { demo: EngineDemo<I, ApFrame>; lang?: Lang; step?: number; input?: I; bare?: boolean } = $props();
</script>

<DemoFigure {demo} {lang} {step} {input} {bare}>
	{#snippet draw(frame: ApFrame)}<ArrayPointersView {frame} {lang} />{/snippet}
</DemoFigure>
