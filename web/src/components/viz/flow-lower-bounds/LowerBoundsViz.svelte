<script lang="ts">
	/** Interactive feasible circulation with lower bounds (templates/graphs/flow-lower-bounds.cpp). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import GraphDemoView from './GraphDemoView.svelte';
	import type { GraphFrame } from './graph-frame';
	import { lbDemo } from './lowerbounds';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={lbDemo} {lang}>
	{#snippet draw(frame: GraphFrame)}<GraphDemoView {frame} {lang} />{/snippet}
</DemoPlayer>
