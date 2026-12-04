<script lang="ts">
	/** `<CirclePolygonViz client:visible lang="en" />`: circle_polygon_area one edge at a time (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { polygonDemo } from './circles';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={polygonDemo} {lang} />
