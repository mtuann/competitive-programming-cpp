<script lang="ts">
	/** Interactive Mo's algorithm on the Powerful Array statistic. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import MoView from './MoView.svelte';
	import { moDemo, type MoFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={moDemo} {lang}>
	{#snippet draw(frame: MoFrame)}<MoView {frame} {lang} />{/snippet}
</DemoPlayer>
