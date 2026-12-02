<script lang="ts" generics="I">
	/**
	 * Interactive segment-tree visualizer (input editor, Run / Random / Example, share link, code panel).
	 * A page wraps it once: `<SegTreeEngine demo={myDemo} {lang} />` inside a tiny MyViz.svelte.
	 */
	import type { Lang } from '../../kit/types';
	import DemoPlayer from '../../kit/stepper/DemoPlayer.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import SegTreeView from './SegTreeView.svelte';
	import type { StFrame } from './types';

	let { demo, lang = 'en', input, readonly = false }: { demo: EngineDemo<I, StFrame>; lang?: Lang; input?: I; readonly?: boolean } = $props();
</script>

<DemoPlayer {demo} {lang} {input} {readonly}>
	{#snippet draw(frame: StFrame)}<SegTreeView {frame} {lang} />{/snippet}
</DemoPlayer>
