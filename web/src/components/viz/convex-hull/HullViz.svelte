<script lang="ts">
	/** `<HullViz client:visible lang="en" variant="boundary" />`: Andrew's monotone chain on the CSES sample. */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { hullBoundaryDemo, hullDemo } from './hull';

	let { lang = 'en', variant = 'corners' }: { lang?: Lang; variant?: 'corners' | 'boundary' } = $props();
	const demo = $derived(variant === 'boundary' ? hullBoundaryDemo : hullDemo);
</script>

{#key variant}
	<GeometryEngine {demo} {lang} />
{/key}
