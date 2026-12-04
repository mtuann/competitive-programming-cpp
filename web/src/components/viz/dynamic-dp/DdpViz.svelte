<script lang="ts">
	/** Interactive dynamic DP (templates/dp/dynamic-dp-hld.cpp): HLD, the plain DP once, chain products, updates. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import DdpView from './DdpView.svelte';
	import { ddpDemo, type DdpFrame } from './ddp';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={ddpDemo} {lang}>
	{#snippet draw(frame: DdpFrame)}<DdpView {frame} {lang} />{/snippet}
</DemoPlayer>
