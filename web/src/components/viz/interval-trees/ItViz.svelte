<script lang="ts">
	/** Interactive interval tree: treap inserts, then first_overlap and for_each_overlap. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import BstView from '../balanced-bsts/BstView.svelte';
	import { itDemo, type ItFrame } from './itree';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={itDemo} {lang}>
	{#snippet draw(frame: ItFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} radius={22} />{/snippet}
</DemoPlayer>
