<script lang="ts">
	/** `<TriangulationViz client:visible lang="en" />`: Lawson's edge flips to the Delaunay triangulation, then its Voronoi diagram (geometry engine). */
	import GeometryEngine from '../engines/geometry/GeometryEngine.svelte';
	import type { Lang } from '../kit/types';
	import { flipDemo } from './delaunay';

	let { lang = 'en' }: { lang?: Lang } = $props();
</script>

<GeometryEngine demo={flipDemo} {lang} />
