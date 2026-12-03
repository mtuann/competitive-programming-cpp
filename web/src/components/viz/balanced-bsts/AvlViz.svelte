<script lang="ts">
	/** Interactive AVL tree: insert and erase with the four rotation cases. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import BstView from './BstView.svelte';
	import { avlDemo, type AvlFrame } from './avl';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={avlDemo} {lang}>
	{#snippet draw(frame: AvlFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoPlayer>
