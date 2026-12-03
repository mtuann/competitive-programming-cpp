<script lang="ts">
	/** Interactive ODT (Chtholly tree): split, assign, add, k-th smallest, power sum. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import OdtView from './OdtView.svelte';
	import { odtDemo, type OdtFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={odtDemo} {lang}>
	{#snippet draw(frame: OdtFrame)}<OdtView {frame} {lang} />{/snippet}
</DemoPlayer>
