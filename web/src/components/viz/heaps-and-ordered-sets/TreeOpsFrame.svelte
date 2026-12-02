<script lang="ts" generics="I">
	/** Static figure of one step of heapDemo / bstDemo (no JS): use WITHOUT `client:` in MDX. */
	import DemoFigure from '../kit/stepper/DemoFigure.svelte';
	import type { EngineDemo } from '../kit/stepper/demo';
	import type { Lang } from '../kit/types';
	import TreeFrameView from './TreeFrameView.svelte';
	import type { TreeFrame } from './tree-ops';

	let { demo, lang = 'en', step = -1, input }: { demo: EngineDemo<I, TreeFrame>; lang?: Lang; step?: number; input?: I } = $props();
</script>

<DemoFigure {demo} {lang} {step} {input}>
	{#snippet draw(frame: TreeFrame)}<TreeFrameView {frame} {lang} />{/snippet}
</DemoFigure>
