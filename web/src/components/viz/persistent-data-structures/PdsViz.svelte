<script lang="ts">
	/** Interactive persistent segment tree (path copying) on a CSES 1737 input. Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import PdsView from './PdsView.svelte';
	import { pdsDemo, type PdsFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={pdsDemo} {lang}>
	{#snippet draw(frame: PdsFrame)}<PdsView {frame} {lang} />{/snippet}
</DemoPlayer>
