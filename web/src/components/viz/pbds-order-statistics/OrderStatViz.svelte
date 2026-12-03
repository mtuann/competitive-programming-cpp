<script lang="ts">
	/** Interactive find_by_order / order_of_key descents on a tree with subtree sizes. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import OsFrameView from './OsFrameView.svelte';
	import { osDemo, type OsFrame } from './os-tree';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={osDemo} {lang}>
	{#snippet draw(frame: OsFrame)}<OsFrameView {frame} {lang} />{/snippet}
</DemoPlayer>
