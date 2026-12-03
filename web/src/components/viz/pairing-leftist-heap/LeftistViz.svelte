<script lang="ts">
	/** Interactive leftist heap (templates/data-structures/leftist-heap-meldable-pq.cpp): merge, meld, pop. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import LeftistView from './LeftistView.svelte';
	import { leftistDemo, type HeapFrame } from './leftist';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={leftistDemo} {lang}>
	{#snippet draw(frame: HeapFrame)}<LeftistView {frame} {lang} />{/snippet}
</DemoPlayer>
