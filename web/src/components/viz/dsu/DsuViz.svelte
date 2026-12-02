<script lang="ts">
	/** Interactive DSU: unite / same with union by size and path compression, running the template's struct. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import DsuView from './DsuView.svelte';
	import { dsuDemo, type DsuFrame } from './dsu';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={dsuDemo} {lang}>
	{#snippet draw(frame: DsuFrame)}<DsuView {frame} {lang} />{/snippet}
</DemoPlayer>
