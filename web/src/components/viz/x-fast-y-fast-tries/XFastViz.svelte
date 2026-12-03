<script lang="ts">
	/** Interactive x-fast trie: insert, erase, next_ge and prev_le with the binary search over the levels. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import XFastView from './XFastView.svelte';
	import { xfastDemo, type XFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={xfastDemo} {lang}>
	{#snippet draw(frame: XFrame)}<XFastView {frame} {lang} />{/snippet}
</DemoPlayer>
