<script lang="ts">
	/** Interactive B-tree: insert with split-on-the-way-down, erase with borrow / merge on the way down. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import BTreeView from './BTreeView.svelte';
	import { btreeDemo, type BTreeFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={btreeDemo} {lang}>
	{#snippet draw(frame: BTreeFrame)}<BTreeView {frame} {lang} />{/snippet}
</DemoPlayer>
