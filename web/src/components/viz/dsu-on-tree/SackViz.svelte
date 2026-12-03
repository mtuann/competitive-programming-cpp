<script lang="ts">
	/** Interactive sack (sack_distinct: keep the heavy child). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import DotView from './DotView.svelte';
	import { sackDemo, type DotFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={sackDemo} {lang}>
	{#snippet draw(frame: DotFrame)}<DotView {frame} {lang} />{/snippet}
</DemoPlayer>
