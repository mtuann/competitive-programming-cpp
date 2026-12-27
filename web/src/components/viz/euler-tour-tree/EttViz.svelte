<script lang="ts">
	/** Interactive Euler tour tree: reroot, link, cut, add and subtree_sum of the template. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import EttView from './EttView.svelte';
	import { ettDemo, type EttFrame } from './ett';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={ettDemo} {lang}>
	{#snippet draw(frame: EttFrame)}<EttView tree={frame.tree} treeTitle={frame.treeTitle} treeCaption={frame.treeCaption} strips={frame.strips} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoPlayer>
