<script lang="ts">
	/** Interactive max-heap push (sift up) / pop (sift down). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import TreeFrameView from './TreeFrameView.svelte';
	import { heapDemo, type TreeFrame } from './tree-ops';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={heapDemo} {lang}>
	{#snippet draw(frame: TreeFrame)}<TreeFrameView {frame} {lang} />{/snippet}
</DemoPlayer>
