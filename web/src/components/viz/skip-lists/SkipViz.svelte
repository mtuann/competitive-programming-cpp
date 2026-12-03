<script lang="ts">
	/** Interactive skip list (templates/data-structures/skiplist-ordered-set.cpp): search, insert, erase. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import SkipView from './SkipView.svelte';
	import { skipDemo, type SkipFrame } from './skiplist';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={skipDemo} {lang}>
	{#snippet draw(frame: SkipFrame)}<SkipView {frame} {lang} />{/snippet}
</DemoPlayer>
