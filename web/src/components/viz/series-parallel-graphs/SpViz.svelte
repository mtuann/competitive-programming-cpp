<script lang="ts">
	/** Interactive series-parallel recognition (SPDecomp::build of templates/graphs/series-parallel.cpp). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import SpView from './SpView.svelte';
	import { spDemo, type SpFrame } from './sp';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={spDemo} {lang}>
	{#snippet draw(frame: SpFrame)}<SpView {frame} {lang} />{/snippet}
</DemoPlayer>
