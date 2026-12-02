<script lang="ts" generics="I">
	/** Interactive array-pointers visualizer: `<XViz client:visible lang="vi" />` wraps this with a demo. */
	import type { Lang } from '../../kit/types';
	import DemoPlayer from '../../kit/stepper/DemoPlayer.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import ArrayPointersView from './ArrayPointersView.svelte';
	import type { ApFrame } from './types';

	let { demo, lang = 'en', input, readonly = false }: { demo: EngineDemo<I, ApFrame>; lang?: Lang; input?: I; readonly?: boolean } = $props();
</script>

<DemoPlayer {demo} {lang} {input} {readonly}>
	{#snippet draw(frame: ApFrame)}<ArrayPointersView {frame} {lang} />{/snippet}
</DemoPlayer>
