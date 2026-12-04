<script lang="ts">
	/** Interactive k shortest walks, Eppstein's method (templates/graphs/k-shortest-walks-eppstein.cpp). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import GraphDemoView from '../flow-lower-bounds/GraphDemoView.svelte';
	import type { GraphFrame } from '../flow-lower-bounds/graph-frame';
	import { kspDemo } from './ksp';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={kspDemo} {lang}>
	{#snippet draw(frame: GraphFrame)}<GraphDemoView {frame} {lang} />{/snippet}
</DemoPlayer>
