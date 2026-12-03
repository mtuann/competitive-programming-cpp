<script lang="ts">
	/** Interactive small-to-large merging (subtree_distinct). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import DotView from './DotView.svelte';
	import { stlDemo, type DotFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={stlDemo} {lang}>
	{#snippet draw(frame: DotFrame)}<DotView {frame} {lang} />{/snippet}
</DemoPlayer>
