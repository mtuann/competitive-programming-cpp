<script lang="ts">
	/** Interactive AHU encoding of two rooted trees with one shared dictionary (TreeCanon::encode). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import IsoView from './IsoView.svelte';
	import { isoDemo, type IsoFrame } from './ahu';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={isoDemo} {lang}>
	{#snippet draw(frame: IsoFrame)}<IsoView {frame} {lang} />{/snippet}
</DemoPlayer>
