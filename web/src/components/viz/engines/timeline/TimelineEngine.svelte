<script lang="ts" generics="I">
	/** Interactive timeline visualizer: `<XViz client:visible lang="vi" />` wraps this with a demo. */
	import type { Lang } from '../../kit/types';
	import DemoPlayer from '../../kit/stepper/DemoPlayer.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import TimelineView from './TimelineView.svelte';
	import type { TlFrame } from './types';

	let { demo, lang = 'en', input, readonly = false }: { demo: EngineDemo<I, TlFrame>; lang?: Lang; input?: I; readonly?: boolean } = $props();
</script>

<DemoPlayer {demo} {lang} {input} {readonly}>
	{#snippet draw(frame: TlFrame)}<TimelineView {frame} {lang} />{/snippet}
</DemoPlayer>
