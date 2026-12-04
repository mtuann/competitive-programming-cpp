<script lang="ts">
	/** Interactive link-cut tree: access, make_root, find_root, link, cut, add and path_sum of the template. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import LctView from './LctView.svelte';
	import { lctDemo, type LctFrame } from './lct';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={lctDemo} {lang}>
	{#snippet draw(frame: LctFrame)}<LctView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoPlayer>
