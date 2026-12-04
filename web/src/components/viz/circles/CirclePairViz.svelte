<script lang="ts">
	/** `<CirclePairViz client:visible lang="en" />`: circle_circle and the common tangents of two circles (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { pairDemo } from './circles';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={pairDemo} {lang} />
