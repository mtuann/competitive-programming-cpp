<script lang="ts">
	/** Interactive splay tree over a sequence: range reversal with sentinels and lazy tags. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import BstView from '../balanced-bsts/BstView.svelte';
	import { splayDemo, type SplayFrame } from './splay';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={splayDemo} {lang}>
	{#snippet draw(frame: SplayFrame)}<BstView panels={frame.panels} stats={frame.stats} legend={frame.legend} {lang} />{/snippet}
</DemoPlayer>
