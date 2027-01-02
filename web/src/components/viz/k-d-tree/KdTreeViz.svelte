<script lang="ts">
	/** `<KdTreeViz client:visible op="nearest" lang="en" />`: build, box sum or nearest point of the k-d tree template. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { buildDemo, nearestDemo, sumDemo } from './kd';

	let { lang = 'en', op }: { lang?: Lang; op: 'build' | 'sum' | 'nearest' } = $props();
</script>

{#if op === 'build'}
	<GeometryEngine demo={buildDemo} {lang} />
{:else if op === 'sum'}
	<GeometryEngine demo={sumDemo} {lang} />
{:else}
	<GeometryEngine demo={nearestDemo} {lang} />
{/if}
