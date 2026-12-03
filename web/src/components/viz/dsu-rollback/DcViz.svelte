<script lang="ts">
	/** Interactive offline dynamic connectivity (TimeSegmentTree + RollbackDSU). Use with client:visible. */
	import DemoPlayer from '../kit/stepper/DemoPlayer.svelte';
	import type { Lang } from '../kit/types';
	import DcView from './DcView.svelte';
	import { dcDemo, type DcFrame } from './model';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<DemoPlayer demo={dcDemo} {lang}>
	{#snippet draw(frame: DcFrame)}<DcView {frame} {lang} />{/snippet}
</DemoPlayer>
