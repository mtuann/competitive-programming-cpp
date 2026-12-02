<script lang="ts">
	/** Interactive lower_bound walk down a balanced binary search tree (the shape of std::set). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import TreeFrameView from './TreeFrameView.svelte';
	import { bstDemo, type TreeFrame } from './tree-ops';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={bstDemo} {lang}>
	{#snippet draw(frame: TreeFrame)}<TreeFrameView {frame} {lang} />{/snippet}
</DemoPlayer>
