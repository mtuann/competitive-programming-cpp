<script lang="ts" generics="I">
	/** Interactive geometry visualizer: `<XViz client:visible lang="vi" />` wraps this with a demo. */
	import type { Lang } from '../../kit/types';
	import DemoPlayer from '../../kit/stepper/DemoPlayer.svelte';
	import type { EngineDemo } from '../../kit/stepper/demo';
	import GeometryView from './GeometryView.svelte';
	import type { GeoFrame } from './types';

	let { demo, lang = 'en', input, readonly = false }: { demo: EngineDemo<I, GeoFrame>; lang?: Lang; input?: I; readonly?: boolean } = $props();
</script>

<DemoPlayer {demo} {lang} {input} {readonly}>
	{#snippet draw(frame: GeoFrame)}<GeometryView {frame} {lang} />{/snippet}
</DemoPlayer>
